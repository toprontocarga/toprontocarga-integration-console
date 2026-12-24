import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildReport } from "@/tests/fixtures/api-health";
import { useApiHealth } from "@/features/api-health/hooks/useApiHealth";
import { ApiHealthOverview } from "../ApiHealthOverview";

vi.mock("@/features/api-health/hooks/useApiHealth", () => ({ useApiHealth: vi.fn() }));

const refetch = vi.fn();

function mockQuery(state: Partial<ReturnType<typeof useApiHealth>>) {
  vi.mocked(useApiHealth).mockReturnValue({
    data: undefined,
    isFetching: false,
    isError: false,
    refetch,
    ...state,
  } as unknown as ReturnType<typeof useApiHealth>);
}

beforeEach(() => {
  refetch.mockReset();
  refetch.mockResolvedValue({});
});

describe("ApiHealthOverview", () => {
  it("shows the four APIs, the admin session and the time of the check (Luanda)", () => {
    const report = buildReport({ statuses: { driver: "down" } });
    mockQuery({ data: report });

    render(<ApiHealthOverview initialReport={report} />);

    expect(screen.getAllByRole("group")).toHaveLength(5);
    expect(screen.getByRole("group", { name: "Driver API" })).toHaveTextContent("Indisponível");
    expect(screen.getByRole("group", { name: "Sessão admin ativa" })).toBeInTheDocument();
    expect(screen.getByText(/Última verificação às 14:05:09/)).toBeInTheDocument();
    expect(useApiHealth).toHaveBeenCalledWith(report);
  });

  it("checks again on demand, with a spinner until the answer arrives", async () => {
    let answer: (value: unknown) => void = () => {};
    refetch.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    mockQuery({ data: buildReport() });

    render(<ApiHealthOverview initialReport={buildReport()} />);
    await userEvent.click(screen.getByRole("button", { name: "Verificar agora" }));

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /A verificar/ })).toBeDisabled();
    answer({});
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Verificar agora" })).toBeEnabled(),
    );
  });

  it("stays quiet while the background polling runs", () => {
    mockQuery({ data: buildReport(), isFetching: true });

    render(<ApiHealthOverview initialReport={buildReport()} />);

    expect(screen.getByRole("button", { name: "Verificar agora" })).toBeEnabled();
  });

  it("keeps the last report and warns when the refresh fails", () => {
    mockQuery({ data: buildReport(), isError: true });

    render(<ApiHealthOverview initialReport={buildReport()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("A mostrar a última verificação");
    expect(screen.getAllByRole("group")).toHaveLength(5);
  });
});
