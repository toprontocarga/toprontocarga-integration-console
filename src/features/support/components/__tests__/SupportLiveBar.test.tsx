import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeEventSource } from "@/tests/fixtures/event-source";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { SupportLiveBar } from "../SupportLiveBar";

// A stable router, as Next.js gives: the hook keeps one stream while the page stays
const router = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const summary = buildSupportConversation();
const otherSummary = { ...summary, id: "other-id", code: "SUP-2026-000999" };

beforeEach(() => {
  vi.useFakeTimers();
  FakeEventSource.reset();
  router.refresh.mockClear();
  vi.stubGlobal("EventSource", FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function push(type: string, data: unknown) {
  act(() => FakeEventSource.latest().emit(type, data));
}

describe("SupportLiveBar", () => {
  it("shows the link and announces the conversations that arrived", () => {
    render(<SupportLiveBar />);

    expect(screen.getByText("A ligar ao suporte…")).toHaveAttribute("data-status", "connecting");
    push("status", { status: "live" });
    expect(screen.getByText("Em direto")).toBeInTheDocument();

    push("queue_new", summary);
    expect(
      screen.getByText(`1 conversa nova desde que abriste a página: ${summary.code}.`),
    ).toBeInTheDocument();
    push("queue_new", otherSummary);
    expect(
      screen.getByText(
        `2 conversas novas desde que abriste a página: ${summary.code}, ${otherSummary.code}.`,
      ),
    ).toBeInTheDocument();
  });

  it("asks for a reload while the gateway is out of reach", () => {
    render(<SupportLiveBar conversationId={summary.id} />);

    act(() => FakeEventSource.latest().fail());

    expect(screen.getByText("Sem tempo real")).toHaveAttribute("data-status", "down");
    expect(screen.getByText(/atualiza a página para ver as novidades/)).toBeInTheDocument();
  });
});
