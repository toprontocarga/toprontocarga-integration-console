import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LinkTabs } from "@/components/ui/LinkTabs";

const tabs = [
  { id: "customer-kyc", label: "KYC de clientes", href: "/approvals?queue=customer-kyc", badge: 2 },
  { id: "vehicles", label: "Veículos", href: "/approvals?queue=vehicles" },
];

describe("LinkTabs", () => {
  it("renders one link per tab and marks the active one", () => {
    render(<LinkTabs tabs={tabs} activeTab="vehicles" label="Filas de aprovação" />);

    const nav = screen.getByRole("navigation", { name: "Filas de aprovação" });
    expect(nav).toBeInTheDocument();
    const active = screen.getByRole("link", { name: "Veículos" });
    expect(active).toHaveAttribute("href", "/approvals?queue=vehicles");
    expect(active).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /KYC de clientes/ })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("shows the badge next to the label", () => {
    render(<LinkTabs tabs={tabs} activeTab="vehicles" label="Filas" />);
    expect(screen.getByRole("link", { name: "KYC de clientes 2" })).toBeInTheDocument();
  });
});
