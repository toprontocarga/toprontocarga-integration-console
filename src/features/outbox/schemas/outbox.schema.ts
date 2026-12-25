import { z } from "zod";

export const OUTBOX_CHANNELS = ["SMS", "EMAIL"] as const;

/** One message of `GET admin/dev/outbox` (dev tools, hml only): an SMS or email the backend sent. */
export const outboxMessageSchema = z.object({
  id: z.string(),
  channel: z.enum(OUTBOX_CHANNELS),
  /** Phone or email, as the backend sent it. */
  to: z.string(),
  subject: z.string().nullable(),
  /** Plain text (emails arrive already stripped of HTML, at most 2000 characters). */
  content: z.string(),
  /** Verification or delivery code the backend found in the message. */
  code: z.string().nullable(),
  createdAt: z.string(),
});

export const outboxMessageListSchema = z.array(outboxMessageSchema);

/**
 * Filter of the page and of the polling Route Handler, read from the URL. `to` is the end of a
 * phone or part of an email; the backend needs at least 3 characters.
 */
export const outboxFilterSchema = z.object({
  to: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .pipe(z.string().min(3, "Indica pelo menos 3 caracteres do telefone ou do email.").optional())
    .optional(),
  channel: z.enum(OUTBOX_CHANNELS).optional().catch(undefined),
});

/** Body of the console's `GET /api/outbox` when the backend answered. */
export const outboxSnapshotSchema = z.object({
  messages: outboxMessageListSchema,
  fetchedAt: z.string(),
});

/** Body of the console's `GET /api/outbox` when it failed (400 filter, 502 backend). */
export const outboxFailureSchema = z.object({ message: z.string() });
