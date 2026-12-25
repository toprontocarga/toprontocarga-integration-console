import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  FIELDS_REFUSED_MESSAGE,
  type ActionErrors,
  type ActionResult,
} from "@/lib/actions/action-result";
import { adminRequest, type AdminRequestOptions } from "@/lib/api/admin-client";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import type { LogContext } from "@/lib/logger";

/** Every catalog code, of any catalog: safe as one segment of the URL. */
const CATALOG_CODE = /^[A-Za-z0-9_-]{2,40}$/;

/**
 * The path of one item, or `null` for a code no catalog accepts. The code is bound on the server
 * but sent back by the browser, so it is checked again before it becomes part of the URL.
 */
export function catalogItemPath(basePath: string, code: string, suffix = ""): string | null {
  return CATALOG_CODE.test(code) ? `${basePath}/${encodeURIComponent(code)}${suffix}` : null;
}

export function invalidCodeFailure(): { error: ActionErrors } {
  return { error: { general: ["Código de catálogo inválido."] } };
}

export interface MutateCatalogOptions<T, R> {
  request: AdminRequestOptions<T>;
  /** For the logs when the backend refuses. */
  context: LogContext;
  /** Form fields named as in the backend body: its refusals show under them. */
  fields?: readonly string[];
  /**
   * Backend error codes that belong to one field, e.g. `{ COUPON_CODE_TAKEN: "code" }`. A name
   * that is not a form field (such as `confirm`) lets the form react to that refusal.
   */
  codeFields?: Readonly<Record<string, string>>;
  toData: (data: T) => R;
}

/** Calls the admin route, refreshes the settings page and never throws to the client. */
export async function mutateCatalog<T, R>({
  request,
  context,
  fields = [],
  codeFields = {},
  toData,
}: MutateCatalogOptions<T, R>): Promise<ActionResult<R>> {
  try {
    const { data, message } = await adminRequest(request);
    revalidatePath(ROUTES.settings);
    return { data: toData(data), message };
  } catch (error) {
    const failure = actionFailure(error, context, { fields });
    const field = isApiError(error) && error.code ? codeFields[error.code] : undefined;
    if (!field) return failure;
    return {
      error: {
        ...failure.error,
        [field]: [getErrorMessage(error)],
        general: fields.includes(field) ? [FIELDS_REFUSED_MESSAGE] : failure.error.general,
      },
    };
  }
}

/** Answers the console does not read: only the envelope's message matters. */
export const ignoredData = z.unknown();

/** What the forms of an item get back: its code (kept, or the one just created). */
export interface CatalogItemSaved {
  code: string;
}
