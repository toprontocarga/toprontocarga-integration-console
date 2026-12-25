"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  createDocumentTypeFormSchema,
  DOCUMENT_TYPE_CHECKBOXES,
  DOCUMENT_TYPE_FORM_FIELDS,
} from "../schemas/document-type.schema";
import { formFields } from "../schemas/form-fields";
import { ignoredData, mutateCatalog, type CatalogItemSaved } from "./mutate-catalog";

/**
 * `POST admin/catalog/document-types` (UC-ADM-10): born active, but asked for only once it is in
 * a document set ("Documentos exigidos").
 */
export async function createDocumentType(
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const form = createDocumentTypeFormSchema.safeParse(
    formFields(formData, DOCUMENT_TYPE_FORM_FIELDS, DOCUMENT_TYPE_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/document-types",
      method: "POST",
      body: form.data,
      schema: ignoredData,
    },
    context: { action: "createDocumentType", code: form.data.code },
    fields: [...DOCUMENT_TYPE_FORM_FIELDS, ...DOCUMENT_TYPE_CHECKBOXES],
    codeFields: { DOCUMENT_TYPE_CODE_TAKEN: "code" },
    toData: () => ({ code: form.data.code }),
  });
}
