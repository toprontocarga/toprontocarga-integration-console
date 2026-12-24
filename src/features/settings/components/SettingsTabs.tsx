import { LinkTabs } from "@/components/ui/LinkTabs";
import { ROUTES } from "@/constants/routes";
import { SETTINGS_TABS } from "../constants";
import type { SettingsTabId } from "../types";

/** One tab per settings area; the active one lives in `?tab=`. */
export function SettingsTabs({ activeTab }: Readonly<{ activeTab: SettingsTabId }>) {
  const tabs = SETTINGS_TABS.map((tab) => ({
    id: tab.id,
    label: tab.label,
    href: `${ROUTES.settings}?tab=${tab.id}`,
  }));
  return <LinkTabs tabs={tabs} activeTab={activeTab} label="Áreas de configuração" />;
}
