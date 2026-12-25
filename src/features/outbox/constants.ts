import type { OutboxChannel } from "./types";

/** The plan polls the outbox every 5 s: a code shows up a few seconds after the app asks for it. */
export const OUTBOX_REFRESH_MS = 5_000;

/** Messages per request (the backend keeps the last 500 for 24 h and caps a request at 200). */
export const OUTBOX_LIMIT = 50;

export const CHANNEL_LABELS: Readonly<Record<OutboxChannel, string>> = {
  SMS: "SMS",
  EMAIL: "Email",
};

/** Tabs of the channel filter; `all` means no `channel` in the URL. */
export const OUTBOX_CHANNEL_TABS = [
  { id: "all", label: "Todos" },
  { id: "SMS", label: "SMS" },
  { id: "EMAIL", label: "Email" },
] as const;
