import { describe, it, expect } from "vitest";
import { NAV_SECTIONS } from "@/constants/navigation";
import { GUIDE_PAGES } from "../constants";
import { COMMON_RECIPES, CONSOLE_PAGE_HELP } from "../content/common";
import { CUSTOMER_GUIDE } from "../content/customer";
import { DRIVER_GUIDE } from "../content/driver";

const navLinks = NAV_SECTIONS.flatMap((section) => section.items).flatMap((item) =>
  item.kind === "link" ? [item] : [],
);
const allRecipes = [...CUSTOMER_GUIDE.recipes, ...DRIVER_GUIDE.recipes, ...COMMON_RECIPES];

describe("guide content", () => {
  it("names each linked page as the menu does and points at that page", () => {
    for (const page of Object.values(GUIDE_PAGES)) {
      const path = page.href.split("?")[0];
      const navItem = navLinks.find((item) => item.href === path);
      expect(navItem, page.href).toBeDefined();
      expect(page.label).toBe(navItem?.label);
    }
  });

  it("explains every page of the menu in the console map, and only those", () => {
    const keys = navLinks.map((item) => item.key).filter((key) => key !== "guides");
    expect(Object.keys(CONSOLE_PAGE_HELP).sort()).toEqual([...keys].sort());
  });

  it("gives every recipe a unique id, a purpose and steps", () => {
    const ids = allRecipes.map((recipe) => recipe.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const recipe of allRecipes) {
      expect(recipe.when.length, recipe.id).toBeGreaterThan(0);
      expect(recipe.steps.length, recipe.id).toBeGreaterThan(1);
      expect(new Set(recipe.steps.map((step) => step.text)).size, recipe.id).toBe(
        recipe.steps.length,
      );
    }
  });

  it("never carries credentials: the console repository is public", () => {
    const text = JSON.stringify([CONSOLE_PAGE_HELP, allRecipes]);

    expect(text).not.toMatch(/[A-Z2-7]{26,}/); // TOTP secrets
    expect(text).not.toMatch(/\w@\d{4,}/); // seed-style passwords such as Name@123456
    expect(text).not.toMatch(/palavra-passe:|password|senha:/i);
    expect(text).not.toMatch(/equipa-cliente|equipa-motorista/); // console usernames
  });
});
