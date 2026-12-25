"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  updateVehicleTypeFormSchema,
  VEHICLE_TYPE_CHECKBOXES,
  VEHICLE_TYPE_FORM_FIELDS,
} from "../schemas/vehicle-type.schema";
import { formFields } from "../schemas/form-fields";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/** `PATCH admin/catalog/vehicle-types/:code`: name, description, icon, capacity and flags. */
export async function updateVehicleType(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/vehicle-types", code);
  if (!path) return invalidCodeFailure();
  const form = updateVehicleTypeFormSchema.safeParse(
    formFields(formData, VEHICLE_TYPE_FORM_FIELDS, VEHICLE_TYPE_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PATCH", body: form.data, schema: ignoredData },
    context: { action: "updateVehicleType", code },
    fields: [...VEHICLE_TYPE_FORM_FIELDS, ...VEHICLE_TYPE_CHECKBOXES],
    toData: () => ({ code }),
  });
}
