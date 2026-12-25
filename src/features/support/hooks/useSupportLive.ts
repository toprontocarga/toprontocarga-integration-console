"use client";

import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { SUPPORT_STREAM_EVENTS, SUPPORT_STREAM_PATH } from "../constants";
import {
  supportConversationSummarySchema,
  supportRealtimeMessageSchema,
} from "../schemas/support.schema";
import type { SupportLinkStatus } from "../types";

const statusPayloadSchema = z.object({ status: z.enum(["connecting", "live", "down"]) });

const noSubscription = () => () => {};
const hasEventSource = () => typeof EventSource !== "undefined";
// The server render assumes a browser with EventSource; the client corrects it after hydration
const assumeEventSource = () => true;

/** Several events in a row (a reply and its echo) become one refresh. */
const REFRESH_DEBOUNCE_MS = 250;

function readPayload<T>(event: Event, schema: z.ZodType<T>): T | null {
  if (!(event instanceof MessageEvent) || typeof event.data !== "string") return null;
  try {
    const parsed = schema.safeParse(JSON.parse(event.data));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export interface SupportLiveOptions {
  /** On a conversation page: only its messages refresh the page. */
  conversationId?: string;
}

export interface SupportLiveState {
  status: SupportLinkStatus;
  /** Codes of the conversations that arrived since the page opened (queue page only). */
  newConversationCodes: readonly string[];
}

/**
 * Listens to the server's support stream (Server-Sent Events) and renders the page again on the
 * server when something it shows changed: the server stays the source of truth, and the page
 * never holds a token. EventSource reconnects by itself; the stream says the state of the link.
 */
export function useSupportLive({ conversationId }: SupportLiveOptions = {}): SupportLiveState {
  const router = useRouter();
  const [status, setStatus] = useState<SupportLinkStatus>("connecting");
  const [newConversationCodes, setNewConversationCodes] = useState<readonly string[]>([]);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supported = useSyncExternalStore(noSubscription, hasEventSource, assumeEventSource);

  useEffect(() => {
    if (!supported) return;
    const source = new EventSource(SUPPORT_STREAM_PATH);
    const refresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null;
        startTransition(() => router.refresh());
      }, REFRESH_DEBOUNCE_MS);
    };

    source.addEventListener(SUPPORT_STREAM_EVENTS.status, (event) => {
      const payload = readPayload(event, statusPayloadSchema);
      if (payload) setStatus(payload.status);
    });
    source.addEventListener(SUPPORT_STREAM_EVENTS.queueNew, (event) => {
      const conversation = readPayload(event, supportConversationSummarySchema);
      if (!conversation || conversationId) return;
      setNewConversationCodes((codes) =>
        codes.includes(conversation.code) ? codes : [...codes, conversation.code],
      );
      refresh();
    });
    source.addEventListener(SUPPORT_STREAM_EVENTS.message, (event) => {
      const payload = readPayload(event, supportRealtimeMessageSchema);
      if (!payload) return;
      if (!conversationId || payload.conversationId === conversationId) refresh();
    });
    source.addEventListener("error", () => setStatus("down"));

    return () => {
      source.close();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [conversationId, router, supported]);

  return { status: supported ? status : "down", newConversationCodes };
}
