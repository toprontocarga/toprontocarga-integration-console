import "server-only";
import type { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { apiRequest } from "@/lib/api/http-client";
import { pricingCatalogSchema } from "../schemas/catalog.schema";
import { commissionRateSchema } from "../schemas/commission.schema";
import { operationalSettingListSchema } from "../schemas/operational-settings.schema";
import {
  walletLimitHistorySchema,
  walletLimitsOverviewListSchema,
} from "../schemas/wallet-limits.schema";
import type { LoadResult, SettingsTabData, SettingsTabId, WalletType } from "../types";

async function load<T>(read: () => Promise<{ data: T }>): Promise<LoadResult<T>> {
  try {
    const { data } = await read();
    return { status: "ok", value: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

function adminRead<T>(path: string, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  return load(() => adminRequest({ path, schema }));
}

/**
 * Reads only what the active tab shows. The catalogs come from the customer API's public route:
 * the admin API has no catalog route yet (see the backend plan for admin catalogs).
 */
export async function getSettingsTab(
  tab: SettingsTabId,
  walletType: WalletType,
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
      const [overview, history] = await Promise.all([
        adminRead("admin/payments/wallet-limits", walletLimitsOverviewListSchema),
        adminRead(`admin/payments/wallet-limits/${walletType}/history`, walletLimitHistorySchema),
      ]);
      return { tab, walletType, overview, history };
    }
    case "catalog":
      return {
        tab,
        catalog: await load(() =>
          apiRequest({
            service: "customer",
            path: "customer/pricing/catalog",
            schema: pricingCatalogSchema,
          }),
        ),
      };
  }
}
