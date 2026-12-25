"use server";

import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { CatalogChange } from "../types";
import { catalogItemPath, ignoredData, invalidCodeFailure, mutateCatalog } from "./mutate-catalog";

/**
 * `POST admin/catalog/document-types/:code/activate|deactivate`. The system codes cannot be
 * deactivated (409) and neither can the last active document of the customer KYC (422).
 */
export async function setDocumentTypeActive(
  code: string,
  active: boolean,
  _previous: ActionState<CatalogChange>,
  _formData: FormData,
): Promise<ActionResult<CatalogChange>> {
  const path = catalogItemPath(
    "admin/catalog/document-types",
    code,
    active ? "/activate" : "/deactivate",
  );
  if (!path) return invalidCodeFailure();

  return mutateCatalog({
    request: { path, method: "POST", schema: ignoredData },
    context: { action: active ? "activateDocumentType" : "deactivateDocumentType", code },
    toData: () => ({ warnings: [] }),
  });
}
