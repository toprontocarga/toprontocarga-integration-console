"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  COUPON_CHECKBOXES,
  COUPON_FORM_FIELDS,
  createCouponFormSchema,
} from "../schemas/coupon.schema";
import { formFields } from "../schemas/form-fields";
import { ignoredData, mutateCatalog, type CatalogItemSaved } from "./mutate-catalog";

/** Backend codes of the coupon form that point at one field. */
const COUPON_CODE_FIELDS = {
  COUPON_CODE_TAKEN: "code",
  COUPON_COMPANY_NOT_FOUND: "companyId",
} as const;

/**
 * `POST admin/catalog/coupons` (UC-ADM-17): born active. The backend checks the terms again on
 * the final state (422 COUPON_TERMS_INVALID, one issue per field).
 */
export async function createCoupon(
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const form = createCouponFormSchema.safeParse(
    formFields(formData, COUPON_FORM_FIELDS, COUPON_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: {
      path: "admin/catalog/coupons",
      method: "POST",
      body: form.data,
      schema: ignoredData,
    },
    context: { action: "createCoupon", code: form.data.code },
    fields: [...COUPON_FORM_FIELDS, ...COUPON_CHECKBOXES],
    codeFields: COUPON_CODE_FIELDS,
    toData: () => ({ code: form.data.code }),
  });
}
