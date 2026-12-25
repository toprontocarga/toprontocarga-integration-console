"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { formFields } from "../schemas/form-fields";
import {
  createShipmentTypeFormSchema,
  SHIPMENT_TYPE_FORM_FIELDS,
} from "../schemas/shipment-type.schema";
import { ignoredData, mutateCatalog, type CatalogItemSaved } from "./mutate-catalog";

/**
 * `POST admin/catalog/shipment-types` (decision DC1): born active. It does not change the price:
 * the pricing engine only knows `interprovincial`.
 */
export async function createShipmentType(
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const form = createShipmentTypeFormSchema.safeParse(
    formFields(formData, SHIPMENT_TYPE_FORM_FIELDS),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/shipment-types",
      method: "POST",
      body: form.data,
      schema: ignoredData,
    },
    context: { action: "createShipmentType", code: form.data.code },
    fields: SHIPMENT_TYPE_FORM_FIELDS,
    codeFields: { SHIPMENT_TYPE_CODE_TAKEN: "code" },
    toData: () => ({ code: form.data.code }),
  });
}
