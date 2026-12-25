import type { z } from "zod";
import type { CatalogSectionData } from "@/features/catalogs";
import type { LoadResult } from "@/lib/api/load-result";
import type { SETTINGS_TABS } from "./constants";
import type { commissionRateSchema } from "./schemas/commission.schema";
import type {
  operationalSettingSchema,
  settingSourceSchema,
} from "./schemas/operational-settings.schema";
import type {
  walletLimitsOverviewSchema,
  walletLimitVersionSchema,
  walletTypeSchema,
} from "./schemas/wallet-limits.schema";

export type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];

export type SettingSource = z.infer<typeof settingSourceSchema>;
export type OperationalSetting = z.infer<typeof operationalSettingSchema>;
export type CommissionRate = z.infer<typeof commissionRateSchema>;
export type WalletType = z.infer<typeof walletTypeSchema>;
export type WalletLimitVersion = z.infer<typeof walletLimitVersionSchema>;
export type WalletLimitsOverview = z.infer<typeof walletLimitsOverviewSchema>;

export type { LoadResult };

/** A group of operational parameters, shown and saved together. */
export interface OperationalSettingGroup {
  id: string;
  label: string;
  note?: string;
  settings: OperationalSetting[];
}

/** What the page loads, only for the active tab. */
export type SettingsTabData =
  | { tab: "operational"; settings: LoadResult<OperationalSetting[]> }
  | { tab: "commission"; commission: LoadResult<CommissionRate> }
  | {
      tab: "wallet-limits";
      walletType: WalletType;
      overview: LoadResult<WalletLimitsOverview[]>;
      history: LoadResult<WalletLimitVersion[]>;
    }
  | { tab: "catalog"; catalog: CatalogSectionData };
