import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { BookOpen } from "lucide-react";
import { SidebarNavItem } from "../SidebarNavItem";

describe("SidebarNavItem", () => {
  it("renders a page as a link, marked when it is the current one", () => {
    render(
      <SidebarNavItem
        item={{ key: "guides", kind: "link", label: "Guias", icon: BookOpen, href: "/guides" }}
        isActive
      />,
    );

    const link = screen.getByRole("link", { name: "Guias" });
    expect(link).toHaveAttribute("href", "/guides");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("renders a module of a later phase disabled, with a coming soon tag", () => {
    render(
      <SidebarNavItem
        item={{ key: "later", kind: "comingSoon", label: "Mais tarde", icon: BookOpen }}
        isActive={false}
      />,
    );

    const item = screen.getByText("Mais tarde").closest("[aria-disabled]");
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(item).toHaveTextContent("Brevemente");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
