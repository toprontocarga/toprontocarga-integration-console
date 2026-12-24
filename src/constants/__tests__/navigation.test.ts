import { describe, it, expect } from "vitest";
import { Gauge } from "lucide-react";
import { isNavItemActive, type NavItem } from "../navigation";

const overview: NavItem = {
  key: "overview",
  kind: "link",
  label: "Visão geral",
  icon: Gauge,
  href: "/",
};
const outbox: NavItem = {
  key: "outbox",
  kind: "link",
  label: "Caixa de saída",
  icon: Gauge,
  href: "/outbox",
};
const soon: NavItem = { key: "guides", kind: "comingSoon", label: "Guias", icon: Gauge };

describe("isNavItemActive", () => {
  it("matches the overview only on /", () => {
    expect(isNavItemActive("/", overview)).toBe(true);
    expect(isNavItemActive("/outbox", overview)).toBe(false);
  });

  it("matches a link and its sub-pages, not look-alike paths", () => {
    expect(isNavItemActive("/outbox", outbox)).toBe(true);
    expect(isNavItemActive("/outbox/123", outbox)).toBe(true);
    expect(isNavItemActive("/outboxes", outbox)).toBe(false);
  });

  it("never marks a coming soon module", () => {
    expect(isNavItemActive("/", soon)).toBe(false);
  });
});
