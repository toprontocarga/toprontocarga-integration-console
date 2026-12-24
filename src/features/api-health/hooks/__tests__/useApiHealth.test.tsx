import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, afterEach } from "vitest";
import { buildReport } from "@/tests/fixtures/api-health";
import { useApiHealth } from "../useApiHealth";

function wrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(() => vi.restoreAllMocks());

describe("useApiHealth", () => {
  it("reads and validates the console's health route", async () => {
    const report = buildReport();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify(report), { status: 200 }));

    const { result } = renderHook(() => useApiHealth(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(report));
    expect(fetchSpy).toHaveBeenCalledWith("/api/api-health", { cache: "no-store" });
  });

  it("starts from the server report without fetching while it is fresh", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const report = { ...buildReport(), checkedAt: new Date().toISOString() };

    const { result } = renderHook(() => useApiHealth(report), { wrapper });

    expect(result.current.data).toEqual(report);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fails when the route answers with an error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 500 }));

    const { result } = renderHook(() => useApiHealth(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Não foi possível verificar a saúde das APIs.");
  });
});
