import "server-only";
import { SUPPORT_STREAM_EVENTS } from "../constants";
import { createSocketSupportSource } from "./socket-source";
import { getSupportHub, type SupportHubMessage, type SupportRealtimeHub } from "./support-hub";

/** The server's hub, fed by the admin API's WebSocket unless the fake backend replaced it. */
export function supportHub(): SupportRealtimeHub {
  return getSupportHub(() => createSocketSupportSource);
}

/** One Server-Sent Events frame: the event name and its JSON payload. */
export function sseFrame(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** The frame a hub message becomes in the browser's stream. */
export function hubMessageFrame(message: SupportHubMessage): string {
  if (message.kind === "status") {
    return sseFrame(SUPPORT_STREAM_EVENTS.status, { status: message.status });
  }
  const { event } = message;
  return event.type === "queue_new"
    ? sseFrame(SUPPORT_STREAM_EVENTS.queueNew, event.conversation)
    : sseFrame(SUPPORT_STREAM_EVENTS.message, event.payload);
}
