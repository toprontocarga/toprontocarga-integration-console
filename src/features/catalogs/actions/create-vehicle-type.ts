"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  createVehicleTypeFormSchema,
  VEHICLE_TYPE_CHECKBOXES,
  VEHICLE_TYPE_FORM_FIELDS,
} from "../schemas/vehicle-type.schema";
import { formFields } from "../schemas/form-fields";
import { ignoredData, mutateCatalog, type CatalogItemSaved } from "./mutate-catalog";

/**
 * `POST admin/catalog/vehicle-types` (UC-ADM-09): the type is born inactive and without a tariff,
 * so it reaches no app until someone sets its tariff and activates it.
 */
export async function createVehicleType(
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const form = createVehicleTypeFormSchema.safeParse(
    formFields(formData, VEHICLE_TYPE_FORM_FIELDS, VEHICLE_TYPE_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/vehicle-types",
      method: "POST",
      body: form.data,
      schema: ignoredData,
    },
    context: { action: "createVehicleType", code: form.data.code },
    fields: [...VEHICLE_TYPE_FORM_FIELDS, ...VEHICLE_TYPE_CHECKBOXES],
    codeFields: { VEHICLE_TYPE_CODE_TAKEN: "code" },
    toData: () => ({ code: form.data.code }),
  });
}
