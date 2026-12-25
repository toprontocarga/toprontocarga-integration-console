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

    const general = screen.getByRole("navigation", { name: "Geral" });
    const guides = within(general).getByText("Guias").closest("[aria-disabled]");
    expect(guides).toHaveAttribute("aria-disabled", "true");
    expect(guides).toHaveTextContent("Brevemente");
    expect(within(general).queryByRole("link", { name: /Guias/ })).not.toBeInTheDocument();
  });

  it("links support, disputes and incidents in the operation section", () => {
    render(<ConsoleSidebar />);

    const operations = screen.getByRole("navigation", { name: "Operação" });
    for (const [name, href] of [
      ["Suporte", "/support"],
      ["Disputas", "/disputes"],
      ["Incidentes", "/incidents"],
    ]) {
      expect(within(operations).getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(within(operations).queryByText("Brevemente")).not.toBeInTheDocument();
  });

  it("links the personas and both simulators", () => {
    render(<ConsoleSidebar />);

    expect(screen.getByRole("link", { name: "Personas" })).toHaveAttribute("href", "/personas");
    const simulators = screen.getByRole("navigation", { name: "Simuladores" });
    expect(within(simulators).getByRole("link", { name: "Motorista simulado" })).toHaveAttribute(
      "href",
      "/simulators/driver",
    );
    expect(within(simulators).getByRole("link", { name: "Cliente simulado" })).toHaveAttribute(
      "href",
      "/simulators/customer",
    );
  });
});
