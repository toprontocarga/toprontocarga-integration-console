import { z } from "zod";
import { CATALOG_LIMITS, CODE_PATTERNS } from "../constants";
import { codeField, decimalField, descriptionField, nameField } from "./form-fields";

/** `admin/catalog/cargo-types` (PR-C2, UC-ADM-24). */

export const adminCargoTypeSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  maxWeightKg: z.number(),
  isActive: z.boolean(),
  /** Used by the backend's own code: cannot be deactivated. */
  isSystemCode: z.boolean(),
  /** `false` = any vehicle type with enough capacity. */
  restrictsVehicleTypes: z.boolean(),
  compatibleVehicleTypes: z.array(
    z.object({ code: z.string(), name: z.string(), isActive: z.boolean() }),
  ),
  /** `false` = no active vehicle type can carry this cargo. */
  hasActiveVehicleType: z.boolean(),
});

export const adminCargoTypeListSchema = z.array(adminCargoTypeSchema);

/** `POST :code/activate|deactivate`: may warn that no active vehicle type can carry it. */
export const cargoTypeStateResultSchema = z.object({
  warnings: z.array(z.object({ code: z.string(), message: z.string() })),
});

const editableFields = {
  name: nameField(),
  description: descriptionField,
  maxWeightKg: decimalField({
    label: "o peso máximo",
    max: CATALOG_LIMITS.weightMaxKg,
    maxLabel: "100 000 kg",
  }),
};

/** Body of `POST admin/catalog/cargo-types`: born active, accepting any vehicle. */
export const createCargoTypeFormSchema = z.object({
  code: codeField(
    CODE_PATTERNS.cargo,
    "O código usa só letras, algarismos e _ (2 a 40 caracteres).",
  ),
  ...editableFields,
});

export const updateCargoTypeFormSchema = z.object(editableFields);

export const CARGO_TYPE_FORM_FIELDS = ["code", "name", "description", "maxWeightKg"] as const;

/** Body of `PUT :code/compatible-vehicle-types`: an empty list = any vehicle with capacity. */
export const compatibleVehicleTypesFormSchema = z.object({
  vehicleTypeCodes: z
    .array(z.string().regex(CODE_PATTERNS.lowercase, "Código de tipo de veículo inválido."))
    .max(50, "No máximo 50 tipos de veículo."),
});
