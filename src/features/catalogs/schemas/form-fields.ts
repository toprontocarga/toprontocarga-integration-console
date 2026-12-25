import { z } from "zod";
import { CATALOG_LIMITS, LUANDA_UTC_OFFSET } from "../constants";

/**
 * Form fields as the browser sends them (text) turned into the values of the backend's bodies.
 * The limits repeat the backend DTOs so a wrong value never leaves the console.
 */

export function codeField(pattern: RegExp, message: string) {
  return z.string().trim().min(1, "Indica o código.").regex(pattern, message);
}

export function nameField() {
  return z
    .string()
    .trim()
    .min(CATALOG_LIMITS.nameMin, "O nome deve ter pelo menos 2 caracteres.")
    .max(CATALOG_LIMITS.nameMax, "O nome deve ter no máximo 80 caracteres.");
}

/** Blank = no description (`null` also clears the saved one). */
export const descriptionField = z
  .string()
  .trim()
  .max(CATALOG_LIMITS.descriptionMax, "A descrição deve ter no máximo 200 caracteres.")
  .transform((text) => (text === "" ? null : text));

const DECIMAL_TEXT = /^\d+([.,]\d+)?$/;

/** A positive decimal typed in Angola ("1,5" or "1.5"), up to `max`. */
export function decimalField(options: { label: string; max: number; maxLabel: string }) {
  return z
    .string()
    .trim()
    .min(1, `Indica ${options.label}.`)
    .pipe(z.string().regex(DECIMAL_TEXT, "Usa só algarismos, com vírgula para as décimas."))
    .transform((text) => Number(text.replace(",", ".")))
    .refine((value) => value > 0, "Tem de ser maior que zero.")
    .refine((value) => value <= options.max, `Vai até ${options.maxLabel}.`);
}

/** Like `decimalField`, but blank = no value (`null`). */
export function optionalDecimalField(options: { label: string; max: number; maxLabel: string }) {
  return z.union([z.literal("").transform(() => null), decimalField(options)]);
}

/** A whole number from 1 to `max` (kwanzas or uses): digits only. */
export function wholeNumberField(options: { label: string; max: number; maxLabel: string }) {
  return z
    .string()
    .trim()
    .min(1, `Indica ${options.label}.`)
    .pipe(z.string().regex(/^\d+$/, "Usa um número inteiro, sem casas decimais."))
    .transform(Number)
    .refine((value) => value >= 1, "Tem de ser pelo menos 1.")
    .refine((value) => value <= options.max, `Vai até ${options.maxLabel}.`);
}

/** Like `wholeNumberField`, but blank = no limit (`null`). */
export function optionalWholeNumberField(options: {
  label: string;
  max: number;
  maxLabel: string;
}) {
  return z.union([z.literal("").transform(() => null), wholeNumberField(options)]);
}

/** A checkbox: the browser sends "on" when ticked and nothing otherwise. */
export const checkboxField = z
  .string()
  .optional()
  .transform((value) => value === "on" || value === "true");

/** Optional https address (the apps open it); blank = none. */
export const httpsUrlField = z
  .string()
  .trim()
  .max(CATALOG_LIMITS.iconUrlMax, "O endereço deve ter no máximo 500 caracteres.")
  .refine((text) => text === "" || /^https:\/\/[^\s]+\.[^\s]+$/.test(text), {
    message: "Usa um endereço https, p. ex. https://cdn.topronto.ao/icone.png.",
  })
  .transform((text) => (text === "" ? null : text));

const DATE_TIME_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/**
 * A `datetime-local` field, read as Luanda time and sent with its offset:
 * "2027-01-31T23:59" → "2027-01-31T23:59:00+01:00".
 */
export const luandaDateTimeField = z
  .string()
  .trim()
  .min(1, "Indica a data e a hora.")
  .pipe(z.string().regex(DATE_TIME_LOCAL, "Data inválida."))
  .transform((text) => `${text.length === 16 ? `${text}:00` : text}${LUANDA_UTC_OFFSET}`);

/** Text of a form field ("" when absent), so every schema works on strings. */
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** The fields of a form as text, ready for `safeParse`; checkboxes keep `undefined` when unticked. */
export function formFields(
  formData: FormData,
  names: readonly string[],
  checkboxes: readonly string[] = [],
): Record<string, string | undefined> {
  const fields: Record<string, string | undefined> = {};
  for (const name of names) fields[name] = formText(formData, name);
  for (const name of checkboxes) {
    const value = formData.get(name);
    fields[name] = typeof value === "string" ? value : undefined;
  }
  return fields;
}
