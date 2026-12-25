"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { CARGO_TYPE_FORM_FIELDS, updateCargoTypeFormSchema } from "../schemas/cargo-type.schema";
import { formFields } from "../schemas/form-fields";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/** `PATCH admin/catalog/cargo-types/:code`: name, description and maximum weight. */
export async function updateCargoType(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/cargo-types", code);
  if (!path) return invalidCodeFailure();
  const form = updateCargoTypeFormSchema.safeParse(formFields(formData, CARGO_TYPE_FORM_FIELDS));
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PATCH", body: form.data, schema: ignoredData },
    context: { action: "updateCargoType", code },
    fields: CARGO_TYPE_FORM_FIELDS,
    toData: () => ({ code }),
  });
}
