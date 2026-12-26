import type { ApiDocsId } from "@/constants/api-docs";

/** One guide per team, matching the console users of hml (`CONSOLE_USERS`). */
export type GuideTeamId = "customer" | "driver";

/** Console page a step points to: the link text is the page name as the menu shows it. */
export interface GuidePageLink {
  label: string;
  href: string;
}

export interface GuideStep {
  /** UI copy (pt); quotes («…») name labels exactly as the console shows them. */
  text: string;
  link?: GuidePageLink;
}

/** A task an app team does with the console, as numbered steps. */
export interface GuideRecipe {
  id: string;
  title: string;
  /** When the team needs it, in one sentence. */
  when: string;
  steps: readonly GuideStep[];
}

export interface GuideTeam {
  id: GuideTeamId;
  /** Tab label */
  label: string;
  /** Which app the team builds */
  app: string;
  recipes: readonly GuideRecipe[];
}

/** One line of the console map: a page and what it solves. */
export interface ConsolePageSummary {
  key: string;
  label: string;
  href: string;
  help: string;
}

export interface ApiDocsLink {
  id: ApiDocsId;
  name: string;
  /** Who calls the API */
  usedBy: string;
  url: string;
}
