import type { z } from "zod";
import type {
  outboxFilterSchema,
  outboxMessageSchema,
  outboxSnapshotSchema,
} from "./schemas/outbox.schema";

export type OutboxMessage = z.infer<typeof outboxMessageSchema>;
export type OutboxChannel = OutboxMessage["channel"];
export type OutboxFilter = z.infer<typeof outboxFilterSchema>;
export type OutboxSnapshot = z.infer<typeof outboxSnapshotSchema>;

/**
 * What the outbox query can answer: the messages, a filter the backend would refuse (answered
 * without a request), or a failure of the backend (dev tools off, API down).
 */
export type OutboxResult =
  | ({ status: "ok" } & OutboxSnapshot)
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };
