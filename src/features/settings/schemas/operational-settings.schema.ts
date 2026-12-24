import { z } from "zod";

/** Where a parameter's value comes from: saved in the backoffice, the API's `.env`, or the code. */
export const settingSourceSchema = z.enum(["BACKOFFICE", "ENV", "DEFAULT"]);

/** One entry of `GET admin/settings/operational` (UC-ADM-12). */
export const operationalSettingSchema = z.object({
  /** camelCase name, the key of the PATCH body, e.g. `matchingMaxAttempts`. */
  name: z.string(),
  value: z.number(),
  source: settingSourceSchema,
  /** pt, with the unit in brackets, e.g. "Raio inicial do matching (km)". */
  description: z.string(),
  min: z.number(),
  max: z.number(),
  /** Use cases that read it, e.g. "UC-CLI-13, UC-CLI-14". */
  usedIn: z.string(),
  updatedByAdminId: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export const operationalSettingListSchema = z.array(operationalSettingSchema);

/** Inputs of the form are named `setting.<name>`, so no other form field can pass for one. */
export const SETTING_FIELD_PREFIX = "setting.";

const settingNameSchema = z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,63}$/, "Parâmetro inválido.");

const integerTextSchema = z
  .string()
  .trim()
  .min(1, "Indica um valor.")
  .pipe(z.string().regex(/^-?\d+$/, "O valor tem de ser um número inteiro."))
  .transform(Number);

/**
 * The changed parameters only (the form drops the others): sending an unchanged value would store
 * it and turn a default into a backoffice value. Ranges are checked by the browser and the backend.
 */
export const operationalSettingsFormSchema = z
  .record(settingNameSchema, integerTextSchema)
  .refine((values) => Object.keys(values).length > 0, {
    message: "Não alteraste nenhum valor.",
  });
