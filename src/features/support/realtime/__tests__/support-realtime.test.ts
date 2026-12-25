// @vitest-environment node
import { EventEmitter } from "node:events";
import type { Socket } from "socket.io-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { createSocketSupportSource, SUPPORT_GATEWAY } from "../socket-source";
import {
  getSupportHub,
  setSupportSourceFactory,
  SupportRealtimeHub,
  type SupportEventSink,
  type SupportHubMessage,
} from "../support-hub";
import { hubMessageFrame, sseFrame } from "../support-stream";

const conversation = buildSupportConversation();
const { messages, ...summary } = conversation;
const messagePayload = {
  conversationId: conversation.id,
  conversationCode: conversation.code,
  freightId: conversation.freightId,
  recipientUserId: conversation.requesterUserId,
  message: messages[0]!,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** A hub whose source the test drives through the sink it received. */
function hubWithSource(idleCloseMs = 1_000) {
  const close = vi.fn();
  let sink: SupportEventSink | null = null;
  const factory = vi.fn((received: SupportEventSink) => {
    sink = received;
    return { close };
  });
  const hub = new SupportRealtimeHub(() => factory, idleCloseMs);
  return { hub, factory, close, sink: () => sink! };
}

describe("SupportRealtimeHub", () => {
  it("opens one source for every listener and gives each the state of the link", () => {
    const { hub, factory, sink } = hubWithSource();
    const first: SupportHubMessage[] = [];
    const second: SupportHubMessage[] = [];

    hub.subscribe((message) => first.push(message));
    sink().status("live");
    hub.subscribe((message) => second.push(message));
    sink().event({ type: "queue_new", conversation: summary });

    expect(factory).toHaveBeenCalledTimes(1);
    expect(hub.listenerCount).toBe(2);
    expect(first).toEqual([
      { kind: "status", status: "connecting" },
      { kind: "status", status: "live" },
      { kind: "event", event: { type: "queue_new", conversation: summary } },
    ]);
    expect(second).toEqual([
      { kind: "status", status: "live" },
      { kind: "event", event: { type: "queue_new", conversation: summary } },
    ]);
  });

  it("sends a state only when it changes, and survives a failing listener", () => {
    vi.spyOn(logger, "warn").mockImplementation(() => {});
    const { hub, sink } = hubWithSource();
    const received = vi.fn();
    let calls = 0;
    hub.subscribe(() => {
      calls += 1;
      if (calls > 1) throw new Error("closed stream");
    });
    hub.subscribe(received);

    sink().status("connecting");
    sink().status("down");
    sink().status("down");

    expect(received.mock.calls.map(([message]) => message)).toEqual([
      { kind: "status", status: "connecting" },
      { kind: "status", status: "down" },
    ]);
    expect(hub.status).toBe("down");
    expect(logger.warn).toHaveBeenCalledWith("Support stream listener failed", {
      error: "Error: closed stream",
    });
  });

  it("closes the source a while after the last page left, unless one comes back", () => {
    vi.useFakeTimers();
    const { hub, factory, close } = hubWithSource(1_000);

    const leave = hub.subscribe(() => {});
    leave();
    vi.advanceTimersByTime(500);
    const leaveAgain = hub.subscribe(() => {});
    vi.advanceTimersByTime(1_000);
    expect(close).not.toHaveBeenCalled();

    leaveAgain();
    leaveAgain();
    vi.advanceTimersByTime(1_000);
    expect(close).toHaveBeenCalledTimes(1);
    expect(hub.status).toBe("connecting");

    hub.subscribe(() => {});
    expect(factory).toHaveBeenCalledTimes(2);
    hub.close();
  });

  it("keeps one hub per process and lets the fake backend replace the WebSocket", () => {
    const fallback = vi.fn(() => ({ close: vi.fn() }));
    const fake = vi.fn(() => ({ close: vi.fn() }));
    const hub = getSupportHub(() => fallback);
    expect(getSupportHub(() => fallback)).toBe(hub);

    setSupportSourceFactory(fake);
    const leave = hub.subscribe(() => {});
    expect(fake).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    leave();
    hub.close();

    setSupportSourceFactory(null);
    hub.subscribe(() => {});
    expect(fallback).toHaveBeenCalledTimes(1);
    hub.close();
  });
});

describe("stream frames", () => {
  it("writes an event name and its JSON for each hub message", () => {
    expect(sseFrame("status", { status: "live" })).toBe(
      'event: status\ndata: {"status":"live"}\n\n',
    );
    expect(hubMessageFrame({ kind: "status", status: "down" })).toBe(
      'event: status\ndata: {"status":"down"}\n\n',
    );
    expect(
      hubMessageFrame({ kind: "event", event: { type: "queue_new", conversation: summary } }),
    ).toBe(sseFrame("queue_new", summary));
    expect(
      hubMessageFrame({ kind: "event", event: { type: "message", payload: messagePayload } }),
    ).toBe(sseFrame("message", messagePayload));
  });
});

/** Enough of a socket.io client for the source: events in, `connect` and `disconnect` out. */
class FakeSocket extends EventEmitter {
  connect = vi.fn();
  disconnect = vi.fn();
}

function socketSource(options: { getToken?: () => Promise<string> } = {}) {
  const socket = new FakeSocket();
  const connect = vi.fn((_url: string, _options: unknown) => socket as unknown as Socket);
  const invalidateToken = vi.fn();
  const sink = { event: vi.fn(), status: vi.fn() };
  const source = createSocketSupportSource(sink, {
    connect: connect as never,
    getToken: options.getToken ?? (() => Promise.resolve("admin-token")),
    invalidateToken,
  });
  const auth = (connect.mock.calls[0]?.[1] as { auth: (cb: (data: object) => void) => void }).auth;
  return { socket, connect, invalidateToken, sink, source, auth };
}

describe("createSocketSupportSource", () => {
  it("connects to the support namespace over WebSocket with a fresh token each time", async () => {
    let calls = 0;
    const { connect, auth } = socketSource({ getToken: () => Promise.resolve(`token-${++calls}`) });

    expect(connect.mock.calls[0]?.[0]).toBe("http://admin-api/support");
    expect(connect.mock.calls[0]?.[1]).toMatchObject({ transports: ["websocket"] });
    const first = await new Promise((resolve) => auth(resolve));
    const second = await new Promise((resolve) => auth(resolve));
    expect([first, second]).toEqual([{ token: "token-1" }, { token: "token-2" }]);
  });

  it("connects without a token when there is no admin session", async () => {
    vi.spyOn(logger, "warn").mockImplementation(() => {});
    const { auth } = socketSource({ getToken: () => Promise.reject(new Error("login failed")) });

    expect(await new Promise((resolve) => auth(resolve))).toEqual({});
    expect(logger.warn).toHaveBeenCalledWith("Support gateway: no admin session", {
      message: expect.any(String),
    });
  });

  it("reports the state of the link and passes the gateway's events on", () => {
    vi.spyOn(logger, "warn").mockImplementation(() => {});
    const { socket, sink } = socketSource();

    socket.emit("connect");
    socket.emit(SUPPORT_GATEWAY.queueNew, summary);
    socket.emit(SUPPORT_GATEWAY.message, messagePayload);
    socket.emit(SUPPORT_GATEWAY.queueNew, { id: 1 });
    socket.emit(SUPPORT_GATEWAY.message, { conversationId: 1 });
    socket.emit("connect_error", new Error("ECONNREFUSED"));

    expect(sink.status.mock.calls).toEqual([["live"], ["down"]]);
    expect(sink.event.mock.calls).toEqual([
      [{ type: "queue_new", conversation: summary }],
      [{ type: "message", payload: messagePayload }],
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      "Support gateway: unexpected new conversation",
      expect.anything(),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Support gateway: unexpected message",
      expect.anything(),
    );
  });

  it("drops a refused token and tries again after the server closed the socket", async () => {
    vi.useFakeTimers();
    vi.spyOn(logger, "warn").mockImplementation(() => {});
    const { socket, invalidateToken, auth, sink } = socketSource();
    await new Promise((resolve) => auth(resolve));

    socket.emit(SUPPORT_GATEWAY.exception, { code: "UNAUTHORIZED" });
    socket.emit("disconnect", "io server disconnect");
    socket.emit(SUPPORT_GATEWAY.exception, { code: "UNAUTHORIZED" });

    expect(invalidateToken).toHaveBeenCalledTimes(1);
    expect(invalidateToken).toHaveBeenCalledWith("admin-token");
    expect(sink.status).toHaveBeenLastCalledWith("down");
    expect(socket.connect).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5_000);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it("leaves other disconnections to socket.io and stops for good when closed", () => {
    vi.useFakeTimers();
    const { socket, source } = socketSource();

    socket.emit("disconnect", "transport close");
    vi.advanceTimersByTime(5_000);
    expect(socket.connect).not.toHaveBeenCalled();

    socket.emit("disconnect", "io server disconnect");
    source.close();
    vi.advanceTimersByTime(5_000);
    expect(socket.connect).not.toHaveBeenCalled();
    expect(socket.disconnect).toHaveBeenCalledTimes(1);
    expect(socket.listenerCount("connect")).toBe(0);
  });
});
