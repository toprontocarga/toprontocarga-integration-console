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

  it("links the guides; no module is left coming soon", () => {
    render(<ConsoleSidebar />);

    const general = screen.getByRole("navigation", { name: "Geral" });
    expect(within(general).getByRole("link", { name: "Guias" })).toHaveAttribute("href", "/guides");
    expect(screen.queryByText("Brevemente")).not.toBeInTheDocument();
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
