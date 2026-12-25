import { describe, it, expect } from "vitest";
import { Gauge } from "lucide-react";
import type { NavSection } from "@/constants/navigation";
import { buildConsoleMap, getGuideTeam, guideTeamHref, parseGuideTeam } from "../utils";

describe("parseGuideTeam", () => {
  it("accepts the two teams", () => {
    expect(parseGuideTeam("customer")).toBe("customer");
    expect(parseGuideTeam("driver")).toBe("driver");
  });

  it("falls back to the customer team for a missing or unknown value", () => {
    expect(parseGuideTeam(undefined)).toBe("customer");
    expect(parseGuideTeam("backend")).toBe("customer");
  });
});

describe("getGuideTeam and guideTeamHref", () => {
  it("returns the guide of each team and the link of its tab", () => {
    expect(getGuideTeam("customer").label).toBe("Equipa do cliente");
    expect(getGuideTeam("driver").label).toBe("Equipa do motorista");
    expect(guideTeamHref("driver")).toBe("/guides?team=driver");
  });
});

describe("buildConsoleMap", () => {
  it("lists every page of the menu but the guides, in menu order, with its help", () => {
    const pages = buildConsoleMap();

    expect(pages[0]).toMatchObject({ key: "overview", label: "Visão geral", href: "/" });
    expect(pages.map((page) => page.key)).not.toContain("guides");
    expect(pages.map((page) => page.href)).toContain("/support");
    expect(pages.every((page) => page.help.length > 0)).toBe(true);
  });

  it("skips coming soon modules and pages without help text", () => {
    const sections: NavSection[] = [
      {
        title: "Teste",
        items: [
          { key: "outbox", kind: "link", label: "Caixa de saída", icon: Gauge, href: "/outbox" },
          { key: "new-page", kind: "link", label: "Página nova", icon: Gauge, href: "/new" },
          { key: "later", kind: "comingSoon", label: "Depois", icon: Gauge },
        ],
      },
    ];

    const pages = buildConsoleMap(sections, { outbox: "Códigos", later: "Ainda não" });

    expect(pages).toEqual([
      { key: "outbox", label: "Caixa de saída", href: "/outbox", help: "Códigos" },
    ]);
  });
});
