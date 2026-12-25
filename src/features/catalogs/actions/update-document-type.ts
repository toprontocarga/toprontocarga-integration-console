"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  DOCUMENT_TYPE_CHECKBOXES,
  DOCUMENT_TYPE_FORM_FIELDS,
  updateDocumentTypeFormSchema,
} from "../schemas/document-type.schema";
import { formFields } from "../schemas/form-fields";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/** `PATCH admin/catalog/document-types/:code`: applies to new uploads only. */
export async function updateDocumentType(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/document-types", code);
  if (!path) return invalidCodeFailure();
  const form = updateDocumentTypeFormSchema.safeParse(
    formFields(formData, DOCUMENT_TYPE_FORM_FIELDS, DOCUMENT_TYPE_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PATCH", body: form.data, schema: ignoredData },
    context: { action: "updateDocumentType", code },
    fields: [...DOCUMENT_TYPE_FORM_FIELDS, ...DOCUMENT_TYPE_CHECKBOXES],
    toData: () => ({ code }),
  });
}
