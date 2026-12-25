import "server-only";
import { z } from "zod";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { ApiError } from "@/lib/api/errors";
import { API_PREFIX, type ApiService } from "@/lib/api/services";

const DEFAULT_TIMEOUT_MS = 10_000;

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequestOptions<T> {
  service: ApiService;
  /** Route after `/api/v1`, e.g. `admin/auth/me`. */
  path: string;
  method?: HttpMethod;
  /** Sent as JSON. */
  body?: unknown;
  /** Sent as `multipart/form-data` (photos); `fetch` sets the boundary. Takes the place of `body`. */
  formData?: FormData;
  accessToken?: string;
  /** Schema of the `data` field of the envelope (or of the whole body when `envelope` is false). */
  schema: z.ZodType<T>;
  /**
   * `false` for the few routes that answer with the result itself instead of `{ message, data }`
   * (the trip steps of the driver API). Defaults to `true`.
   */
  envelope?: boolean;
  timeoutMs?: number;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  status: number;
}

/** `message` of a body without envelope, when the route sends one. */
const rawMessageSchema = z.object({ message: z.string() });

const fieldErrorSchema = z.object({ field: z.string(), message: z.string() });

/**
 * Error body of the backend (RFC 9457 problem+json from its global exception filter). Refused
 * fields come in `errors` (Zod validation) or in `details.issues` (domain rules such as the
 * coupon terms).
 */
const problemSchema = z.object({
  detail: z.string().optional(),
  code: z.string().optional(),
  errors: z.array(fieldErrorSchema).optional().catch(undefined),
  details: z
    .object({ issues: z.array(fieldErrorSchema).optional().catch(undefined) })
    .optional()
    .catch(undefined),
});

/** Detail the backend sends with every Zod validation error: the field messages say more. */
const GENERIC_VALIDATION_DETAIL = "Validation failed";

function problemMessage(problem: z.infer<typeof problemSchema>): string | undefined {
  const fieldErrors = problem.errors ?? [];
  if (fieldErrors.length > 0 && (!problem.detail || problem.detail === GENERIC_VALIDATION_DETAIL)) {
    return fieldErrors.map((error) => error.message).join(" ");
  }
  return problem.detail;
}

const SERVICE_BASE_URL: Record<ApiService, () => string> = {
  customer: () => env.CUSTOMER_API_URL,
  driver: () => env.DRIVER_API_URL,
  business: () => env.BUSINESS_API_URL,
  admin: () => env.ADMIN_API_URL,
};

export function buildApiUrl(service: ApiService, path: string): string {
  return `${SERVICE_BASE_URL[service]()}${API_PREFIX}/${path.replace(/^\/+/, "")}`;
}

function parseJson(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * The only place that calls the backend over HTTP. Adds the timeout and the bearer token, reads
 * the `{ message, data }` envelope, validates `data` with the caller's schema and turns every
 * failure into an `ApiError` with a Portuguese message.
 */
export async function apiRequest<T>(options: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
  const { service, path, method = "GET", body, formData, accessToken, schema } = options;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const details = { service, path };
  // Outside the try: a configuration error must not look like an unreachable API
  const url = buildApiUrl(service, path);

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined && !formData) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: formData ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    throw new ApiError(
      timedOut
        ? `A API ${service} não respondeu em ${Math.round(timeoutMs / 1000)} s.`
        : `Não foi possível contactar a API ${service}.`,
      { ...details, kind: timedOut ? "timeout" : "network" },
      { cause: error },
    );
  }

  const payload = parseJson(await response.text());

  if (!response.ok) {
    const problem = problemSchema.safeParse(payload);
    const detail = problem.success ? problemMessage(problem.data) : undefined;
    throw new ApiError(detail ?? `A API ${service} respondeu com o erro ${response.status}.`, {
      ...details,
      kind: "http",
      status: response.status,
      code: problem.success ? problem.data.code : undefined,
      fieldErrors: problem.success
        ? [...(problem.data.errors ?? []), ...(problem.data.details?.issues ?? [])]
        : undefined,
    });
  }

  const invalidResponse = (error: z.ZodError) => {
    logger.error("Unexpected API response", error, { service, path });
    return new ApiError(`A API ${service} devolveu uma resposta inesperada.`, {
      ...details,
      kind: "invalid-response",
      status: response.status,
    });
  };

  if (options.envelope === false) {
    const result = schema.safeParse(payload);
    if (!result.success) throw invalidResponse(result.error);
    const raw = rawMessageSchema.safeParse(payload);
    return {
      data: result.data,
      message: raw.success ? raw.data.message : "",
      status: response.status,
    };
  }

  const envelope = z.object({ message: z.string().default(""), data: schema }).safeParse(payload);
  if (!envelope.success) throw invalidResponse(envelope.error);

  return { data: envelope.data.data, message: envelope.data.message, status: response.status };
}
