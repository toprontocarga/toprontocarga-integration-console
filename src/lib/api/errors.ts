import type { ApiService } from "@/lib/api/services";

/**
 * - `network`: the API could not be reached (DNS, refused connection, TLS);
 * - `timeout`: no answer within the time limit;
 * - `http`: the API answered with an error status (`status` and `code` come from it);
 * - `invalid-response`: the answer does not match the expected contract;
 * - `configuration`: the console itself is set up wrong (e.g. the service admin has no TOTP);
 * - `unauthenticated`: nobody is logged in to the console, so the call was not made.
 */
export type ApiErrorKind =
  "network" | "timeout" | "http" | "invalid-response" | "configuration" | "unauthenticated";

/** One field the backend refused, e.g. `{ field: "basePriceAoa", message: "..." }`. */
export interface ApiFieldError {
  /** Path of the field in the request body, dot-separated: `documents.0.documentTypeCode`. */
  field: string;
  message: string;
}

export interface ApiErrorDetails {
  kind: ApiErrorKind;
  service: ApiService;
  path: string;
  /** HTTP status, when the API answered. */
  status?: number;
  /** Backend error code (`code` of the problem+json body), e.g. `ADMIN_SESSION_EXPIRED`. */
  code?: string;
  /** Fields of the request body the backend refused (validation errors, coupon terms). */
  fieldErrors?: readonly ApiFieldError[];
}

/** Every failure of `lib/api` is an `ApiError`, with a message in Portuguese ready for the UI. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly service: ApiService;
  readonly path: string;
  readonly status?: number;
  readonly code?: string;
  readonly fieldErrors: readonly ApiFieldError[];

  constructor(message: string, details: ApiErrorDetails, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ApiError";
    this.kind = details.kind;
    this.service = details.service;
    this.path = details.path;
    this.status = details.status;
    this.code = details.code;
    this.fieldErrors = details.fieldErrors ?? [];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** User-facing message for any thrown value. */
export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) return error.message;
  return "Ocorreu um erro inesperado. Tenta novamente.";
}
