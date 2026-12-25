"use server";

import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { CatalogChange } from "../types";
import { catalogItemPath, ignoredData, invalidCodeFailure, mutateCatalog } from "./mutate-catalog";

/**
 * `POST admin/catalog/shipment-types/:code/activate|deactivate`: an inactive type no longer
 * serves new quotes or orders; `urbano` and `interprovincial` cannot be deactivated (409).
 */
export async function setShipmentTypeActive(
  code: string,
  active: boolean,
  _previous: ActionState<CatalogChange>,
  _formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const path = catalogItemPath(
    "admin/catalog/shipment-types",
    code,
    active ? "/activate" : "/deactivate",
  );
  if (!path) return invalidCodeFailure();

  return mutateCatalog({
    request: { path, method: "POST", schema: ignoredData },
    context: { action: active ? "activateShipmentType" : "deactivateShipmentType", code },
    toData: () => ({ warnings: [] }),
  });
}
