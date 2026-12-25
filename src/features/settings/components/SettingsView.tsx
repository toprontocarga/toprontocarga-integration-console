import { CatalogView } from "@/features/catalogs";
import type { SettingsTabData } from "../types";
import { CommissionRatePanel } from "./CommissionRatePanel";
import { OperationalSettingsPanel } from "./OperationalSettingsPanel";
import { WalletLimitsPanel } from "./WalletLimitsPanel";

/** The active tab's panel. */
export function SettingsView({ data }: Readonly<{ data: SettingsTabData }>) {
  switch (data.tab) {
    case "operational":
      return <OperationalSettingsPanel result={data.settings} />;
    case "commission":
      return <CommissionRatePanel result={data.commission} />;
    case "wallet-limits":
      return (
        <WalletLimitsPanel
          walletType={data.walletType}
          overview={data.overview}
          history={data.history}
        />
      );
    case "catalog":
      return <CatalogView data={data.catalog} />;
  }
}
