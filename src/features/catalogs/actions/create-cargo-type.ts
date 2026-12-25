"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { CARGO_TYPE_FORM_FIELDS, createCargoTypeFormSchema } from "../schemas/cargo-type.schema";
import { formFields } from "../schemas/form-fields";
import { ignoredData, mutateCatalog, type CatalogItemSaved } from "./mutate-catalog";

/**
 * `POST admin/catalog/cargo-types` (UC-ADM-24): born active and accepting any vehicle with enough
 * capacity until its compatible vehicle types are set.
 */
export async function createCargoType(
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const form = createCargoTypeFormSchema.safeParse(formFields(formData, CARGO_TYPE_FORM_FIELDS));
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/cargo-types",
      method: "POST",
      body: form.data,
      schema: ignoredData,
    },
    context: { action: "createCargoType", code: form.data.code },
    fields: CARGO_TYPE_FORM_FIELDS,
    codeFields: { CARGO_TYPE_CODE_TAKEN: "code" },
    toData: () => ({ code: form.data.code }),
  });
}
