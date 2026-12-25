import { NAV_SECTIONS, type NavSection } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { DEFAULT_GUIDE_TEAM, GUIDE_TEAM_TABS } from "./constants";
import { CONSOLE_PAGE_HELP } from "./content/common";
import { CUSTOMER_GUIDE } from "./content/customer";
import { DRIVER_GUIDE } from "./content/driver";
import type { ConsolePageSummary, GuideTeam, GuideTeamId } from "./types";

const GUIDES: Readonly<Record<GuideTeamId, GuideTeam>> = {
  customer: CUSTOMER_GUIDE,
  driver: DRIVER_GUIDE,
};

/** `?team=` of the page; anything unknown falls back to the customer team. */
export function parseGuideTeam(value: string | undefined): GuideTeamId {
  return GUIDE_TEAM_TABS.find((tab) => tab.id === value)?.id ?? DEFAULT_GUIDE_TEAM;
}

export function getGuideTeam(id: GuideTeamId): GuideTeam {
  return GUIDES[id];
}

export function guideTeamHref(id: GuideTeamId): string {
  return `${ROUTES.guides}?team=${id}`;
}

/**
 * Every page of the menu with what it solves, in menu order. The guides themselves are left out,
 * and so is a page with no help text yet (a test keeps the two lists in step).
 */
export function buildConsoleMap(
  sections: readonly NavSection[] = NAV_SECTIONS,
  help: Readonly<Record<string, string>> = CONSOLE_PAGE_HELP,
): ConsolePageSummary[] {
  return sections.flatMap((section) =>
    section.items.flatMap((item) => {
      const text = help[item.key];
      if (item.kind !== "link" || item.href === ROUTES.guides || !text) return [];
      return [{ key: item.key, label: item.label, href: item.href, help: text }];
    }),
  );
}
