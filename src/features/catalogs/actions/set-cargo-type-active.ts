"use server";

import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { cargoTypeStateResultSchema } from "../schemas/cargo-type.schema";
import type { CatalogChange } from "../types";
import { catalogItemPath, invalidCodeFailure, mutateCatalog } from "./mutate-catalog";

/**
 * `POST admin/catalog/cargo-types/:code/activate|deactivate` (UC-ADM-24). Existing orders do not
 * change; `medio` is used by the backend and cannot be deactivated (409).
 */
export async function setCargoTypeActive(
  code: string,
  active: boolean,
  _previous: ActionState<CatalogChange>,
  _formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const path = catalogItemPath(
    "admin/catalog/cargo-types",
    code,
    active ? "/activate" : "/deactivate",
  );
  if (!path) return invalidCodeFailure();

  return mutateCatalog({
    request: { path, method: "POST", schema: cargoTypeStateResultSchema },
    context: { action: active ? "activateCargoType" : "deactivateCargoType", code },
    toData: (data) => ({ warnings: data.warnings.map((warning) => warning.message) }),
  });
}
