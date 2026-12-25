"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { formFields } from "../schemas/form-fields";
import {
  VEHICLE_TARIFF_FORM_FIELDS,
  vehicleTariffFormSchema,
} from "../schemas/vehicle-type.schema";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/**
 * `PUT admin/catalog/vehicle-types/:code/tariff` (UC-ADM-11), in whole kwanzas. Applies to new
 * quotes; the ones already issued keep their price.
 */
export async function setVehicleTypeTariff(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/vehicle-types", code, "/tariff");
  if (!path) return invalidCodeFailure();
  const form = vehicleTariffFormSchema.safeParse(formFields(formData, VEHICLE_TARIFF_FORM_FIELDS));
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PUT", body: form.data, schema: ignoredData },
    context: { action: "setVehicleTypeTariff", code },
    fields: VEHICLE_TARIFF_FORM_FIELDS,
    toData: () => ({ code }),
  });
}
