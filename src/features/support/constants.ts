import type { BadgeVariant } from "@/components/ui/Badge";

/** States of a support conversation (UC-ADM-22), in the order of the filter tabs. */
export const SUPPORT_STATUS_IDS = ["OPEN", "IN_PROGRESS", "CLOSED"] as const;

export type SupportStatusId = (typeof SUPPORT_STATUS_IDS)[number];

export const SUPPORT_STATUSES: readonly { id: SupportStatusId; label: string }[] = [
  { id: "OPEN", label: "Abertas" },
  { id: "IN_PROGRESS", label: "Em atendimento" },
  { id: "CLOSED", label: "Encerradas" },
];

export const SUPPORT_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  CLOSED: "default",
};

/** Same limit as the backend (`SUPPORT_MESSAGE_MAX_LENGTH`). */
export const SUPPORT_MESSAGE_MAX_LENGTH = 2000;

/** Conversations per page of the queue (the backend allows up to 100). */
export const SUPPORT_QUEUE_LIMIT = 50;

/** Route Handler that streams the support events to the browser (Server-Sent Events). */
export const SUPPORT_STREAM_PATH = "/api/support/stream";

/** Names of the events the stream sends; the payload of each is JSON. */
export const SUPPORT_STREAM_EVENTS = {
  status: "status",
  queueNew: "queue_new",
  message: "message",
} as const;

/** Comment line sent while nothing happens, so proxies do not close the stream. */
export const SUPPORT_STREAM_HEARTBEAT_MS = 25_000;
