import "server-only";
import { logger } from "@/lib/logger";
import type { SupportLinkStatus, SupportLiveEvent } from "../types";

/** Where an upstream source delivers what the gateway pushed and the state of its link. */
export interface SupportEventSink {
  event(event: SupportLiveEvent): void;
  status(status: SupportLinkStatus): void;
}

/** A live upstream of support events (the WebSocket to the admin API, or the fake backend). */
export interface SupportEventSource {
  close(): void;
}

export type SupportEventSourceFactory = (sink: SupportEventSink) => SupportEventSource;

/** What each browser stream receives. */
export type SupportHubMessage =
  { kind: "status"; status: SupportLinkStatus } | { kind: "event"; event: SupportLiveEvent };

export type SupportHubListener = (message: SupportHubMessage) => void;

/** Keeps the WebSocket open this long after the last page closed, so a reload does not reconnect. */
const IDLE_CLOSE_MS = 30_000;

/**
 * Fans the support events out to every open page. One upstream source for the whole server,
 * opened by the first page that listens and closed a while after the last one left.
 */
export class SupportRealtimeHub {
  private readonly listeners = new Set<SupportHubListener>();
  private source: SupportEventSource | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private linkStatus: SupportLinkStatus = "connecting";

  constructor(
    private readonly resolveFactory: () => SupportEventSourceFactory,
    private readonly idleCloseMs = IDLE_CLOSE_MS,
  ) {}

  get status(): SupportLinkStatus {
    return this.linkStatus;
  }

  get listenerCount(): number {
    return this.listeners.size;
  }

  /** Starts listening; the listener first gets the current state of the link. */
  subscribe(listener: SupportHubListener): () => void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (!this.source) this.open();
    this.listeners.add(listener);
    listener({ kind: "status", status: this.linkStatus });

    return () => {
      if (!this.listeners.delete(listener) || this.listeners.size > 0 || !this.source) return;
      this.idleTimer = setTimeout(() => this.close(), this.idleCloseMs);
      this.idleTimer.unref?.();
    };
  }

  /** Closes the upstream source now (server shutdown, tests). */
  close(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    this.source?.close();
    this.source = null;
    this.linkStatus = "connecting";
  }

  private open(): void {
    this.linkStatus = "connecting";
    this.source = this.resolveFactory()({
      event: (event) => this.broadcast({ kind: "event", event }),
      status: (status) => {
        if (status === this.linkStatus) return;
        this.linkStatus = status;
        this.broadcast({ kind: "status", status });
      },
    });
  }

  private broadcast(message: SupportHubMessage): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(message);
      } catch (error) {
        logger.warn("Support stream listener failed", { error: String(error) });
      }
    }
  }
}

// One hub per server process, kept on globalThis: route handlers and the instrumentation hook may
// be bundled apart, and hot reload in `next dev` must not open a second WebSocket.
const globalForSupport = globalThis as typeof globalThis & {
  consoleSupportHub?: SupportRealtimeHub;
  consoleSupportSourceFactory?: SupportEventSourceFactory;
};

/**
 * Replaces the upstream source: the fake backend (API_MOCKING=enabled) feeds the hub instead of
 * the admin API's WebSocket. `null` goes back to the WebSocket.
 */
export function setSupportSourceFactory(factory: SupportEventSourceFactory | null): void {
  if (factory) {
    globalForSupport.consoleSupportSourceFactory = factory;
  } else {
    delete globalForSupport.consoleSupportSourceFactory;
  }
}

export function getSupportHub(defaultFactory: () => SupportEventSourceFactory): SupportRealtimeHub {
  globalForSupport.consoleSupportHub ??= new SupportRealtimeHub(
    () => globalForSupport.consoleSupportSourceFactory ?? defaultFactory(),
  );
  return globalForSupport.consoleSupportHub;
}
