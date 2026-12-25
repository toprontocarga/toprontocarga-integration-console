import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildOutboxMessage } from "@/tests/fixtures/outbox";
import { useOutboxMessages } from "../useOutboxMessages";

function wrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

afterEach(() => vi.restoreAllMocks());

describe("useOutboxMessages", () => {
  it("polls the console's route with the filter and validates the answer", async () => {
    const snapshot = { messages: [buildOutboxMessage()], fetchedAt: "2026-12-24T09:30:05.000Z" };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(snapshot));

    const { result } = renderHook(() => useOutboxMessages({ to: "923", channel: "SMS" }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toEqual(snapshot));
    expect(fetchSpy).toHaveBeenCalledWith("/api/outbox?to=923&channel=SMS", { cache: "no-store" });
  });

  it("calls the route without a query when there is no filter", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ messages: [], fetchedAt: "2026-12-24T09:30:05.000Z" }));

    renderHook(() => useOutboxMessages({}), { wrapper });

    await waitFor(() =>
      expect(fetchSpy).toHaveBeenCalledWith("/api/outbox", { cache: "no-store" }),
    );
  });

  it("starts from the server list without fetching while it is fresh", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const snapshot = { messages: [], fetchedAt: new Date().toISOString() };

    const { result } = renderHook(() => useOutboxMessages({}, snapshot), { wrapper });

    expect(result.current.data).toEqual(snapshot);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fails with the route's message, or a generic one", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({ message: "A consola de integração não está disponível." }, 502),
    );
    const { result } = renderHook(() => useOutboxMessages({}), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("A consola de integração não está disponível.");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("oops", { status: 500 }));
    const { result: generic } = renderHook(() => useOutboxMessages({ to: "abc" }), { wrapper });
    await waitFor(() => expect(generic.current.isError).toBe(true));
    expect(generic.current.error?.message).toBe("Não foi possível atualizar a caixa de saída.");
  });
});
