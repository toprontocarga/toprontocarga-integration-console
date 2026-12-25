"use server";

import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import {
  activateVehicleTypeResultSchema,
  deactivateVehicleTypeResultSchema,
} from "../schemas/vehicle-type.schema";
import type { CatalogChange } from "../types";
import { catalogItemPath, invalidCodeFailure, mutateCatalog } from "./mutate-catalog";

/**
 * `POST admin/catalog/vehicle-types/:code/activate|deactivate` (UC-ADM-09). Activating needs a
 * tariff (422); deactivating the only active vehicle of a cargo type needs `confirm` (409
 * VEHICLE_TYPE_LAST_COMPATIBLE, which the form turns into a confirmation step).
 */
export async function setVehicleTypeActive(
  code: string,
  active: boolean,
  _previous: ActionState<CatalogChange>,
  formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const path = catalogItemPath(
    "admin/catalog/vehicle-types",
    code,
    active ? "/activate" : "/deactivate",
  );
  if (!path) return invalidCodeFailure();

  if (active) {
    return mutateCatalog({
      request: { path, method: "POST", schema: activateVehicleTypeResultSchema },
      context: { action: "activateVehicleType", code },
      toData: (data) => ({ warnings: data.warnings.map((warning) => warning.message) }),
    });
  }

  const confirm = formData.get("confirm") === "true";
  return mutateCatalog({
    request: {
      path,
      method: "POST",
      body: confirm ? { confirm: true } : {},
      schema: deactivateVehicleTypeResultSchema,
    },
    context: { action: "deactivateVehicleType", code, confirm },
    codeFields: { VEHICLE_TYPE_LAST_COMPATIBLE: "confirm" },
    toData: (data) => ({
      warnings:
        data.affectedCargoTypeCodes.length > 0
          ? [`Ficaram sem veículo compatível ativo: ${data.affectedCargoTypeCodes.join(", ")}.`]
          : [],
    }),
  });
}
