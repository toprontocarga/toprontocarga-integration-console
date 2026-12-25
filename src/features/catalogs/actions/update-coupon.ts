"use server";

import {
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import {
  COUPON_CHECKBOXES,
  COUPON_FORM_FIELDS,
  updateCouponFormSchema,
} from "../schemas/coupon.schema";
import { formFields } from "../schemas/form-fields";
import {
  catalogItemPath,
  ignoredData,
  invalidCodeFailure,
  mutateCatalog,
  type CatalogItemSaved,
} from "./mutate-catalog";

/**
 * `PATCH admin/catalog/coupons/:code`: applies to new quotes and orders. An expired coupon is no
 * longer edited (409 COUPON_EXPIRED_NOT_EDITABLE): a new one is created instead.
 */
export async function updateCoupon(
  code: string,
  _previous: ActionState<CatalogItemSaved>,
  formData: FormData,
): Promise<ActionResult<CatalogItemSaved>> {
  const path = catalogItemPath("admin/catalog/coupons", code);
  if (!path) return invalidCodeFailure();
  const form = updateCouponFormSchema.safeParse(
    formFields(formData, COUPON_FORM_FIELDS, COUPON_CHECKBOXES),
  );
  if (!form.success) return validationFailure(form.error);

  return mutateCatalog({
    request: { path, method: "PATCH", body: form.data, schema: ignoredData },
    context: { action: "updateCoupon", code },
    fields: [...COUPON_FORM_FIELDS, ...COUPON_CHECKBOXES],
    codeFields: { COUPON_COMPANY_NOT_FOUND: "companyId" },
    toData: () => ({ code }),
  });
}
