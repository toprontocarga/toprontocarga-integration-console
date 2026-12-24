import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { buildReport } from "@/tests/fixtures/api-health";
import { ServiceHealthCard } from "../ServiceHealthCard";

describe("ServiceHealthCard", () => {
  it("shows an API that is up with its response time and uptime", () => {
    const health = buildReport().services[0]!;

    render(<ServiceHealthCard health={health} />);

    const card = screen.getByRole("group", { name: "Customer API" });
    expect(card).toHaveTextContent("App do cliente");
    expect(card).toHaveTextContent("Operacional");
    expect(card).toHaveTextContent("42 ms");
    expect(card).toHaveTextContent("1 h 0 min");
  });

  it("shows why an API is down", () => {
    const health = buildReport({ statuses: { driver: "down" } }).services[1]!;

    render(<ServiceHealthCard health={health} />);

    const card = screen.getByRole("group", { name: "Driver API" });
    expect(card).toHaveTextContent("Indisponível");
    expect(card).toHaveTextContent("Não foi possível contactar a API driver.");
    expect(card).toHaveTextContent("—");
  });

  it("highlights a slow response", () => {
    const health = { ...buildReport().services[3]!, latencyMs: 2_400 };

    render(<ServiceHealthCard health={health} />);

    expect(screen.getByText("2400 ms")).toHaveClass("text-warning");
  });
});
