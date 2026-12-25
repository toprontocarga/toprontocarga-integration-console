import { LinkTabs } from "@/components/ui/LinkTabs";
import { GUIDE_TEAM_TABS } from "../constants";
import type { GuideTeamId } from "../types";
import { guideTeamHref } from "../utils";

export interface GuidesTabsProps {
  activeTeam: GuideTeamId;
}

/** One tab per team; the active one lives in `?team=`, so the page stays a Server Component. */
export function GuidesTabs({ activeTeam }: Readonly<GuidesTabsProps>) {
  const tabs = GUIDE_TEAM_TABS.map((tab) => ({
    id: tab.id,
    label: tab.label,
    href: guideTeamHref(tab.id),
  }));
  return <LinkTabs tabs={tabs} activeTab={activeTeam} label="Guias por equipa" />;
}
