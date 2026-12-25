import "server-only";
import type { z } from "zod";
import {
  getCatalogSection,
  type CatalogSectionId,
  type DocumentRequirementRole,
} from "@/features/catalogs";
import { adminRequest } from "@/lib/api/admin-client";
import { loadResult, type LoadResult } from "@/lib/api/load-result";
import { commissionRateSchema } from "../schemas/commission.schema";
import { operationalSettingListSchema } from "../schemas/operational-settings.schema";
import {
  walletLimitHistorySchema,
  walletLimitsOverviewListSchema,
} from "../schemas/wallet-limits.schema";
import type { SettingsTabData, SettingsTabId, WalletType } from "../types";

function adminRead<T>(path: string, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  return loadResult(() => adminRequest({ path, schema }));
}

/** The page's `?wallet=`, `?catalog=` and `?role=`, already parsed. */
export interface SettingsSelection {
  walletType: WalletType;
  catalogSection: CatalogSectionId;
  requirementRole: DocumentRequirementRole;
}

/** Reads only what the active tab shows (and, in "Catálogos", only the active sub-tab). */
export async function getSettingsTab(
  tab: SettingsTabId,
  selection: SettingsSelection,
): Promise<SettingsTabData> {
  switch (tab) {
    case "operational":
      return {
        tab,
        settings: await adminRead("admin/settings/operational", operationalSettingListSchema),
      };
    case "commission":
      return {
        tab,
        commission: await adminRead(
          "admin/payments/settings/commission-rate",
          commissionRateSchema,
        ),
      };
    case "wallet-limits": {
      const { walletType } = selection;
      const [overview, history] = await Promise.all([
        adminRead("admin/payments/wallet-limits", walletLimitsOverviewListSchema),
        adminRead(`admin/payments/wallet-limits/${walletType}/history`, walletLimitHistorySchema),
      ]);
      return { tab, walletType, overview, history };
    }
    case "catalog":
      return {
        tab,
        catalog: await getCatalogSection(selection.catalogSection, selection.requirementRole),
      };
  }
}
