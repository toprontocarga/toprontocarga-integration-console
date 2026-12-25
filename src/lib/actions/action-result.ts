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

/** Shown above a form when every field the backend refused has its own message below it. */
export const FIELDS_REFUSED_MESSAGE = "Corrige os campos assinalados.";

export interface ActionFailureOptions {
  /**
   * Fields of the form, named as the backend names them in the request body. A field the backend
   * refused gets its message under the field; the others stay in `general`.
   */
  fields?: readonly string[];
}

/** Messages of the refused fields the form has (`documents.0.code` belongs to `documents`). */
function fieldErrorsOf(
  error: unknown,
  fields: readonly string[],
): { mapped: ActionErrors; unmapped: string[] } {
  const mapped: ActionErrors = {};
  const unmapped: string[] = [];
  if (!isApiError(error)) return { mapped, unmapped };
  for (const { field, message } of error.fieldErrors) {
    const name = field.split(".")[0] ?? "";
    if (fields.includes(name)) {
      mapped[name] = [...(mapped[name] ?? []), message];
    } else {
      unmapped.push(message);
    }
  }
  return { mapped, unmapped };
}

/**
 * Turns a failed backend call into a form error. `ApiError` already carries the backend's message
 * in Portuguese; anything else is a bug in the console and gets logged. With `fields`, the
 * backend's refused fields are shown under the form's own fields.
 */
export function actionFailure(
  error: unknown,
  context: LogContext,
  options: ActionFailureOptions = {},
): { error: ActionErrors } {
  if (isApiError(error)) {
    logger.warn("Admin action refused by the backend", {
      ...context,
      status: error.status,
      code: error.code,
    });
  } else {
    logger.error("Admin action failed unexpectedly", error, context);
  }

  const { mapped, unmapped } = fieldErrorsOf(error, options.fields ?? []);
  if (Object.keys(mapped).length === 0) return { error: { general: [getErrorMessage(error)] } };
  return {
    error: {
      ...mapped,
      general: [unmapped.length > 0 ? unmapped.join(" ") : FIELDS_REFUSED_MESSAGE],
    },
  };
}

/** Reads an optional text field of a form: blank becomes `undefined`. */
export function optionalText(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}
