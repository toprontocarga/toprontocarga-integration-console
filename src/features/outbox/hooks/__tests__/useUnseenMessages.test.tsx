import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { OutboxMessage } from "@/features/outbox";
import { buildOutboxMessage } from "@/tests/fixtures/outbox";
import { useUnseenMessages } from "../useUnseenMessages";

const first = buildOutboxMessage({ id: "first" });
const second = buildOutboxMessage({ id: "second" });
const third = buildOutboxMessage({ id: "third" });

function render(initial: OutboxMessage[] | undefined) {
  return renderHook(({ messages }) => useUnseenMessages(messages), {
    initialProps: { messages: initial },
  });
}

describe("useUnseenMessages", () => {
  it("counts the first list as already seen", () => {
    const { result } = render([first]);

    expect(result.current.unseenIds.size).toBe(0);
  });

  it("marks what a later poll brings until the team marks it as seen", () => {
    const { result, rerender } = render([first]);

    rerender({ messages: [third, second, first] });
    expect([...result.current.unseenIds]).toEqual(["third", "second"]);

    act(() => result.current.markAllSeen());
    expect(result.current.unseenIds.size).toBe(0);
  });

  it("takes the first list that arrives as the baseline when the first load failed", () => {
    const { result, rerender } = render(undefined);

    rerender({ messages: [first] });
    expect(result.current.unseenIds.size).toBe(0);

    rerender({ messages: [second, first] });
    expect([...result.current.unseenIds]).toEqual(["second"]);
  });

  it("does nothing when marking with no list", () => {
    const { result } = render(undefined);

    act(() => result.current.markAllSeen());
    expect(result.current.unseenIds.size).toBe(0);
  });
});
