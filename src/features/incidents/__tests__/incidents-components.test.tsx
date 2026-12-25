import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildIncident } from "@/tests/fixtures/support";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";
import { IncidentDetailView } from "../components/IncidentDetailView";
import { IncidentFilters } from "../components/IncidentFilters";
import { IncidentList } from "../components/IncidentList";

const EMERGENCY = MOCK_SUPPORT.emergencyIncident;

describe("IncidentList", () => {
  it("lists each incident with its state, type and severity", () => {
    const resolved = buildIncident({
      id: "resolved-id",
      code: "INC-2026-000303",
      status: "RESOLVED",
      severity: "LOW",
      type: "BLOCKED_ROAD",
      isEmergency: false,
    });
    render(<IncidentList result={{ status: "ok", incidents: [buildIncident(), resolved] }} />);

    const rows = within(screen.getByRole("table", { name: "Incidentes" })).getAllByRole("row");
    expect(within(rows[1]!).getByRole("link", { name: EMERGENCY.code })).toHaveAttribute(
      "href",
      `/incidents/${EMERGENCY.id}`,
    );
    expect(rows[1]).toHaveTextContent("Emergência");
    expect(rows[1]).toHaveTextContent("Acidente");
    expect(rows[1]).toHaveTextContent("Alta");
    expect(rows[2]).toHaveTextContent("Estrada bloqueada");
    expect(rows[2]).not.toHaveTextContent("Emergência");
  });

  it("explains an empty list, a bad filter and a failure", () => {
    const { rerender } = render(<IncidentList result={{ status: "ok", incidents: [] }} />);
    expect(screen.getByText("Sem incidentes")).toBeInTheDocument();

    rerender(<IncidentList result={{ status: "invalid", message: "Filtro desconhecido." }} />);
    expect(screen.getByText("Filtro inválido")).toBeInTheDocument();

    rerender(<IncidentList result={{ status: "error", message: "Erro interno." }} />);
    expect(screen.getByText("Não foi possível carregar os incidentes")).toBeInTheDocument();
  });

  it("filters by state, severity and emergency", () => {
    render(<IncidentFilters filter={{ severity: "HIGH", emergency: "true" }} />);

    const form = screen.getByRole("form", { name: "Filtrar incidentes" });
    expect(within(form).getByLabelText("Gravidade")).toHaveValue("HIGH");
    expect(within(form).getByLabelText("Emergência")).toHaveValue("true");
    expect(within(form).getByLabelText("Estado")).toHaveValue("");
    expect(within(form).getByRole("button", { name: "Filtrar" })).toBeInTheDocument();
  });
});

describe("IncidentDetailView", () => {
  it("shows what the driver reported, read only", () => {
    render(<IncidentDetailView incident={buildIncident()} />);

    expect(screen.getByText("Colisão ligeira na Avenida 21 de Janeiro.")).toBeInTheDocument();
    expect(screen.getAllByText("Emergência").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /-8\.8383/ })).toHaveAttribute(
      "href",
      expect.stringContaining("openstreetmap.org"),
    );
    expect(screen.getByRole("link", { name: "suporte" })).toHaveAttribute("href", "/support");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the resolution and says when there are no photos", () => {
    render(
      <IncidentDetailView
        incident={buildIncident({
          status: "RESOLVED",
          isEmergency: false,
          photos: [],
          resolvedAt: "2026-12-24T12:00:00.000Z",
          resolutionSummary: "Seguro acionado.",
        })}
      />,
    );

    expect(screen.getByText("Sem fotografias.")).toBeInTheDocument();
    expect(screen.getByText("Seguro acionado.")).toBeInTheDocument();
    expect(screen.getByText("Resolvido em")).toBeInTheDocument();
  });
});
