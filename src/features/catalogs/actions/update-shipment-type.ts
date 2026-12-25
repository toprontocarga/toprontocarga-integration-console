"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { formFields } from "../schemas/form-fields";
import {
  SHIPMENT_TYPE_FORM_FIELDS,
  updateShipmentTypeFormSchema,
} from "../schemas/shipment-type.schema";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/** `PATCH admin/catalog/shipment-types/:code`: name and description. */
export async function updateShipmentType(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/shipment-types", code);
  if (!path) return invalidCodeFailure();
  const form = updateShipmentTypeFormSchema.safeParse(
    formFields(formData, SHIPMENT_TYPE_FORM_FIELDS),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PATCH", body: form.data, schema: ignoredData },
    context: { action: "updateShipmentType", code },
    fields: SHIPMENT_TYPE_FORM_FIELDS,
    toData: () => ({ code }),
  });
}
