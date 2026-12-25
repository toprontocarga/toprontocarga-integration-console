"use server";

import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { CatalogChange } from "../types";
import { catalogItemPath, ignoredData, invalidCodeFailure, mutateCatalog } from "./mutate-catalog";

/**
 * `POST admin/catalog/coupons/:code/activate|deactivate`. An expired coupon cannot be activated
 * (409) but can still be deactivated; confirmed orders keep their discount.
 */
export async function setCouponActive(
  code: string,
  active: boolean,
  _previous: ActionState<CatalogChange>,
  _formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const path = catalogItemPath("admin/catalog/coupons", code, active ? "/activate" : "/deactivate");
  if (!path) return invalidCodeFailure();

  return mutateCatalog({
    request: { path, method: "POST", schema: ignoredData },
    context: { action: active ? "activateCoupon" : "deactivateCoupon", code },
    toData: () => ({ warnings: [] }),
  });
}
