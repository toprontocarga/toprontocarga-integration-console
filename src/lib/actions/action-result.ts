import { z } from "zod";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { logger, type LogContext } from "@/lib/logger";

/** Field name → messages (pt). `general` holds the errors that belong to no field. */
export type ActionErrors = Partial<Record<string, string[]>>;

/**
 * What every Server Action returns: never throws to the client.
 * On success `message` is the backend's own confirmation (pt), ready for a toast.
 */
export type ActionResult<T> =
  | { data: T; message: string; error?: never }
  | { data?: never; message?: never; error: ActionErrors };

/** State of a form driven by `useActionState`: `null` until the first submit. */
export type ActionState<T> = ActionResult<T> | null;

/** Errors of a form that failed its Zod schema, per field. */
export function validationFailure(error: z.ZodError): { error: ActionErrors } {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return {
    error: formErrors.length > 0 ? { ...fieldErrors, general: formErrors } : fieldErrors,
  };
}

/**
 * Turns a failed backend call into a form error. `ApiError` already carries the backend's message
 * in Portuguese; anything else is a bug in the console and gets logged.
 */
export function actionFailure(error: unknown, context: LogContext): { error: ActionErrors } {
  if (isApiError(error)) {
    logger.warn("Admin action refused by the backend", {
      ...context,
      status: error.status,
      code: error.code,
    });
  } else {
    logger.error("Admin action failed unexpectedly", error, context);
  }
  return { error: { general: [getErrorMessage(error)] } };
}

/** Reads an optional text field of a form: blank becomes `undefined`. */
export function optionalText(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}
