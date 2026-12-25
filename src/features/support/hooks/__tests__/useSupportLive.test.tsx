import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeEventSource } from "@/tests/fixtures/event-source";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { useSupportLive } from "../useSupportLive";

// A stable router, as Next.js gives: the hook keeps one stream while the page stays
const router = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { messages, ...summary } = buildSupportConversation();
const otherSummary = { ...summary, id: "other-id", code: "SUP-2026-000999" };
const messagePayload = (conversationId: string) => ({
  conversationId,
  conversationCode: summary.code,
  freightId: summary.freightId,
  recipientUserId: summary.requesterUserId,
  message: messages[0]!,
});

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

describe("useSupportLive", () => {
  it("follows the state of the server's link", () => {
    const { result } = renderHook(() => useSupportLive());

    expect(FakeEventSource.latest().url).toBe("/api/support/stream");
    expect(result.current.status).toBe("connecting");
    push("status", { status: "live" });
    expect(result.current.status).toBe("live");
    push("status", { status: "nonsense" });
    push("status", "not json");
    expect(result.current.status).toBe("live");
    act(() => FakeEventSource.latest().fail());
    expect(result.current.status).toBe("down");
  });

  it("collects new conversations on the queue and renders the page again once", () => {
    const { result } = renderHook(() => useSupportLive());

    push("queue_new", summary);
    push("queue_new", summary);
    push("queue_new", otherSummary);
    push("message", messagePayload(summary.id));
    push("queue_new", { code: 1 });

    expect(result.current.newConversationCodes).toEqual([summary.code, otherSummary.code]);
    expect(router.refresh).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(250));
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("on a conversation page, refreshes only for its own messages", () => {
    const { result } = renderHook(() => useSupportLive({ conversationId: summary.id }));

    push("queue_new", summary);
    push("message", messagePayload("other-id"));
    push("message", { conversationId: summary.id });
    act(() => vi.advanceTimersByTime(250));
    expect(router.refresh).not.toHaveBeenCalled();
    expect(result.current.newConversationCodes).toEqual([]);

    push("message", messagePayload(summary.id));
    act(() => vi.advanceTimersByTime(250));
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("closes the stream and drops a pending refresh when the page leaves", () => {
    const { unmount } = renderHook(() => useSupportLive());
    const source = FakeEventSource.latest();

    push("queue_new", summary);
    unmount();
    act(() => vi.advanceTimersByTime(250));

    expect(source.closed).toBe(true);
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("reports no live link where the browser has no EventSource", () => {
    vi.stubGlobal("EventSource", undefined);
    const { result } = renderHook(() => useSupportLive());

    expect(result.current.status).toBe("down");
  });
});
