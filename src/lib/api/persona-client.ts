import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { ApiError, isApiError } from "@/lib/api/errors";
import { apiRequest, type ApiRequestOptions, type ApiResponse } from "@/lib/api/http-client";
import { PersonaSessionManager, personaTokensSchema } from "@/lib/api/persona-session";
import { authorizeConsoleCall } from "@/lib/auth/console-session";

const personaIdSchema = z.guid();

// One cache per server process, kept on globalThis so hot reload in `next dev` keeps it.
const globalForPersonas = globalThis as typeof globalThis & {
  consolePersonaSessions?: PersonaSessionManager;
};

function getPersonaSessions(): PersonaSessionManager {
  globalForPersonas.consolePersonaSessions ??= new PersonaSessionManager({
    issue: async (personaId) => {
      const { data } = await adminRequest({
        path: `admin/dev/personas/${encodeURIComponent(personaId)}/tokens`,
        method: "POST",
        schema: personaTokensSchema,
      });
      return data;
    },
    now: Date.now,
  });
  return globalForPersonas.consolePersonaSessions;
}

export type PersonaRequestOptions<T> = Omit<ApiRequestOptions<T>, "service" | "accessToken"> & {
  /** Account id of the persona (only personas created by the console get tokens). */
  personaId: string;
  /** The API the route belongs to: a persona of the other kind is refused before any call. */
  as: "customer" | "driver";
};

const ROLE_NAMES = { customer: "cliente", driver: "motorista" } as const;

/**
 * Calls the customer or driver API as a test persona, through the same routes as the apps, only
 * for someone logged in to the console. The tokens stay on the server. If the backend refuses the
 * token (401), new tokens are issued and the call is repeated once; a 401 means the route never ran.
 */
export async function personaRequest<T>(
  options: PersonaRequestOptions<T>,
): Promise<ApiResponse<T>> {
  const { personaId, as, ...request } = options;
  await authorizeConsoleCall({ service: as, path: request.path, method: request.method });
  const id = personaIdSchema.safeParse(personaId);
  if (!id.success) {
    throw new ApiError("O id da persona tem de ser um UUID.", {
      kind: "configuration",
      service: as,
      path: request.path,
    });
  }

  const sessions = getPersonaSessions();
  const call = async () => {
    const access = await sessions.getAccess(id.data);
    if (access.service !== as) {
      throw new ApiError(`Esta persona não é de ${ROLE_NAMES[as]}.`, {
        kind: "configuration",
        service: as,
        path: request.path,
      });
    }
    try {
      return await apiRequest({
        ...request,
        service: access.service,
        accessToken: access.accessToken,
      });
    } catch (error) {
      if (isApiError(error) && error.status === 401)
        sessions.invalidate(id.data, access.accessToken);
      throw error;
    }
  };

  try {
    return await call();
  } catch (error) {
    if (!isApiError(error) || error.status !== 401) throw error;
    return call();
  }
}
