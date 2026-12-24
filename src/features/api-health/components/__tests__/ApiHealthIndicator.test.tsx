import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { buildReport } from "@/tests/fixtures/api-health";
import { useApiHealth } from "@/features/api-health/hooks/useApiHealth";
import { ApiHealthIndicator } from "../ApiHealthIndicator";

vi.mock("@/features/api-health/hooks/useApiHealth", () => ({ useApiHealth: vi.fn() }));

function mockReport(data: ReturnType<typeof buildReport> | undefined) {
  vi.mocked(useApiHealth).mockReturnValue({ data } as unknown as ReturnType<typeof useApiHealth>);
}

describe("ApiHealthIndicator", () => {
  it("says it is checking before the first answer", () => {
    mockReport(undefined);

    render(<ApiHealthIndicator />);

    expect(screen.getByRole("status")).toHaveTextContent("A verificar APIs…");
  });

  it("summarises the APIs and the admin session, linking to the overview", () => {
    mockReport(buildReport({ statuses: { admin: "down" } }));

    render(<ApiHealthIndicator />);

    const link = screen.getByRole("link", {
      name: "Saúde das APIs: 3 de 4 operacionais, admin ativo",
    });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveTextContent("3/4 APIs · admin ativo");
  });

  it("tells when there is no admin session", () => {
    mockReport(buildReport({ adminSession: { status: "error", message: "x" } }));

    render(<ApiHealthIndicator />);

    expect(screen.getByRole("link")).toHaveTextContent("4/4 APIs · sem admin");
  });
});
