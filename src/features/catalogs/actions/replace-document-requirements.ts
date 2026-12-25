"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  documentRequirementsFormSchema,
  REQUIRED_FIELD_PREFIX,
  replaceDocumentRequirementsResultSchema,
} from "../schemas/document-requirements.schema";
import { formText } from "../schemas/form-fields";
import type { CatalogChange } from "../types";
import { mutateCatalog } from "./mutate-catalog";

/**
 * `PUT admin/catalog/document-requirements` (UC-ADM-10): replaces the set of one profile and
 * vehicle type. Applies to new registrations and verification cycles.
 */
export async function replaceDocumentRequirements(
  _previous: ActionState<CatalogChange>,
  formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const codes = formData.getAll("documents").filter((value) => typeof value === "string");
  const form = documentRequirementsFormSchema.safeParse({
    role: formText(formData, "role"),
    vehicleTypeCode: formText(formData, "vehicleTypeCode"),
    documents: codes.map((documentTypeCode) => ({
      documentTypeCode,
      isRequired: formData.get(`${REQUIRED_FIELD_PREFIX}${documentTypeCode}`) === "on",
    })),
  });
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/document-requirements",
      method: "PUT",
      body: form.data,
      schema: replaceDocumentRequirementsResultSchema,
    },
    context: {
      action: "replaceDocumentRequirements",
      role: form.data.role,
      vehicleTypeCode: form.data.vehicleTypeCode ?? "ALL",
    },
    fields: ["documents"],
    codeFields: {
      DOCUMENT_TYPE_INVALID: "documents",
      CUSTOMER_KYC_DOCUMENT_REQUIRED: "documents",
    },
    toData: (data) => ({
      warnings:
        data.addedRequiredDocumentCodes.length > 0
          ? [
              `Obrigatórios novos (só para registos e verificações novos): ${data.addedRequiredDocumentCodes.join(", ")}.`,
            ]
          : [],
    }),
  });
}
