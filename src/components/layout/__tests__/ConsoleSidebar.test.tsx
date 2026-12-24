import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ConsoleSidebar } from "../ConsoleSidebar";

// next/navigation is mocked in tests/setup.ts with usePathname() === "/"

describe("ConsoleSidebar", () => {
  it("lists the sections of the plan", () => {
    render(<ConsoleSidebar />);

    for (const section of ["Geral", "Contas", "Simuladores", "Operação"]) {
      expect(screen.getByRole("navigation", { name: section })).toBeInTheDocument();
    }
  });

  it("marks the overview as the current page", () => {
    render(<ConsoleSidebar />);

    const link = screen.getByRole("link", { name: "Visão geral" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("shows later modules disabled with a coming soon tag", () => {
    render(<ConsoleSidebar />);

    const simulators = screen.getByRole("navigation", { name: "Simuladores" });
    const driver = within(simulators).getByText("Motorista simulado").closest("[aria-disabled]");
    expect(driver).toHaveAttribute("aria-disabled", "true");
    expect(driver).toHaveTextContent("Brevemente");
    expect(within(simulators).queryByRole("link")).not.toBeInTheDocument();
  });
});
