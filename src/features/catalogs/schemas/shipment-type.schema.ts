import { z } from "zod";
import { CODE_PATTERNS } from "../constants";
import { codeField, descriptionField, nameField } from "./form-fields";

/** `admin/catalog/shipment-types` (PR-C2, decision DC1). */

export const adminShipmentTypeSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isActive: z.boolean(),
  /** `urbano` and `interprovincial`: used by the pricing engine, cannot be deactivated. */
  isSystemCode: z.boolean(),
});

export const adminShipmentTypeListSchema = z.array(adminShipmentTypeSchema);

const editableFields = { name: nameField(), description: descriptionField };

/** Body of `POST admin/catalog/shipment-types`: born active; does not change the price. */
export const createShipmentTypeFormSchema = z.object({
  code: codeField(
    CODE_PATTERNS.lowercase,
    "O código usa só letras minúsculas, algarismos e _ (2 a 40 caracteres).",
  ),
  ...editableFields,
});

export const updateShipmentTypeFormSchema = z.object(editableFields);

export const SHIPMENT_TYPE_FORM_FIELDS = ["code", "name", "description"] as const;
