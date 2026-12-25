import { z } from "zod";
import { CODE_PATTERNS } from "../constants";
import { checkboxField, codeField, descriptionField, nameField } from "./form-fields";

/** `admin/catalog/document-types` (PR-C3, UC-ADM-10). */

const documentTypeFields = {
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  requiresBackPhoto: z.boolean(),
  requiresExpirationDate: z.boolean(),
  requiresCategory: z.boolean(),
  isActive: z.boolean(),
  /** `bilhete_identidade` and `certidao_comercial`: used by the backend, cannot be deactivated. */
  isSystemCode: z.boolean(),
};

export const adminDocumentTypeSchema = z.object(documentTypeFields);

export const adminDocumentTypeListSchema = z.array(
  z.object({
    ...documentTypeFields,
    usage: z.object({
      /** Driver rules (all drivers or one vehicle type) with this document. */
      driverRuleCount: z.number().int(),
      /** The customer KYC accepts this document. */
      customerRuleCount: z.number().int(),
    }),
  }),
);

const editableFields = {
  name: nameField(),
  description: descriptionField,
  requiresBackPhoto: checkboxField,
  requiresExpirationDate: checkboxField,
  requiresCategory: checkboxField,
};

/** Body of `POST admin/catalog/document-types`: asked for only once it is in a document set. */
export const createDocumentTypeFormSchema = z.object({
  code: codeField(
    CODE_PATTERNS.lowercase,
    "O código usa só letras minúsculas, algarismos e _ (2 a 40 caracteres).",
  ),
  ...editableFields,
});

export const updateDocumentTypeFormSchema = z.object(editableFields);

export const DOCUMENT_TYPE_FORM_FIELDS = ["code", "name", "description"] as const;

export const DOCUMENT_TYPE_CHECKBOXES = [
  "requiresBackPhoto",
  "requiresExpirationDate",
  "requiresCategory",
] as const;
