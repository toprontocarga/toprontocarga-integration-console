// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setSupportSourceFactory, supportHub } from "@/features/support";
import { getConsoleUser } from "@/lib/auth/console-session";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";
import { createMockSupportSource } from "@/tests/mocks/support-backend";
import { GET } from "../route";

beforeEach(() => setSupportSourceFactory(createMockSupportSource));

afterEach(() => {
  supportHub().close();
  setSupportSourceFactory(null);
  vi.useRealTimers();
});

/** Reads the stream until `done` says it has what the test waits for. */
async function readUntil(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  done: (text: string) => boolean,
): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  while (!done(text)) {
    const chunk = await reader.read();
    if (chunk.done) break;
    text += decoder.decode(chunk.value);
  }
  return text;
}

describe("GET /api/support/stream", () => {
  it("answers 401 without a console session and does not join the hub", async () => {
    vi.mocked(getConsoleUser).mockResolvedValueOnce(null);
    const response = await GET(new Request("http://console.test/api/support/stream"));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      message: "A tua sessão na consola terminou. Entra de novo.",
    });
    expect(supportHub().listenerCount).toBe(0);
  });

  it("streams the state of the link and the events, never cached", async () => {
    const controller = new AbortController();
    const response = await GET(
      new Request("http://console.test/api/support/stream", { signal: controller.signal }),
    );

    expect(response.headers.get("Content-Type")).toBe("text/event-stream; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("no-cache, no-store, no-transform");
    const reader = response.body!.getReader();
    const opening = await readUntil(reader, (text) => text.includes('"live"'));
    expect(opening).toContain("retry: 3000\n\n");
    expect(opening).toContain('event: status\ndata: {"status":"connecting"}\n\n');
    expect(opening).toContain('event: status\ndata: {"status":"live"}\n\n');

    // Support answers: the fake backend pushes the message as the gateway would
    await fetch(
      `http://admin-api/api/v1/admin/support/conversations/${MOCK_SUPPORT.openConversation.id}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Já vamos ver." }),
      },
    );
    const event = await readUntil(reader, (text) => text.includes("event: message"));
    expect(event).toContain(`"conversationCode":"${MOCK_SUPPORT.openConversation.code}"`);
    expect(event).toContain('"text":"Já vamos ver."');

    expect(supportHub().listenerCount).toBe(1);
    controller.abort();
    expect(supportHub().listenerCount).toBe(0);
    expect((await reader.read()).done).toBe(true);
  });

  it("sends a heartbeat and lets go of the hub when the page cancels", async () => {
    vi.useFakeTimers();
    const response = await GET(new Request("http://console.test/api/support/stream"));
    const reader = response.body!.getReader();
    await readUntil(reader, (text) => text.includes("connecting"));

    vi.advanceTimersByTime(25_000);
    const ping = await readUntil(reader, (text) => text.includes(": ping"));
    expect(ping).toContain(": ping\n\n");

    await reader.cancel();
    expect(supportHub().listenerCount).toBe(0);
  });
});
