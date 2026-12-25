"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { compatibleVehicleTypesFormSchema } from "../schemas/cargo-type.schema";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/**
 * `PUT admin/catalog/cargo-types/:code/compatible-vehicle-types` (UC-ADM-24, steps 2 and 3):
 * replaces the set; only active vehicle types; none ticked = any vehicle with enough capacity.
 */
export async function setCargoTypeCompatibleVehicleTypes(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/cargo-types", code, "/compatible-vehicle-types");
  if (!path) return invalidCodeFailure();
  const form = compatibleVehicleTypesFormSchema.safeParse({
    vehicleTypeCodes: formData
      .getAll("vehicleTypeCodes")
      .filter((value) => typeof value === "string"),
  });
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PUT", body: form.data, schema: ignoredData },
    context: { action: "setCargoTypeCompatibleVehicleTypes", code },
    fields: ["vehicleTypeCodes"],
    codeFields: { COMPATIBLE_VEHICLE_TYPE_INVALID: "vehicleTypeCodes" },
    toData: () => ({ code }),
  });
}
