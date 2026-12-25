import { ROUTES } from "@/constants/routes";
import { outboxFilterSchema } from "./schemas/outbox.schema";
import type { OutboxChannel, OutboxFilter, OutboxMessage } from "./types";

export type OutboxFilterParse =
  | { success: true; filter: OutboxFilter }
  | { success: false; filter: OutboxFilter; message: string };

/**
 * Reads the filter from the URL (`?to=&channel=`). An unknown channel is ignored; a `to` the
 * backend would refuse (fewer than 3 characters) is reported, keeping what was typed.
 */
export function parseOutboxFilter(input: {
  to?: string | undefined;
  channel?: string | undefined;
}): OutboxFilterParse {
  const parsed = outboxFilterSchema.safeParse(input);
  if (parsed.success) return { success: true, filter: parsed.data };

  const channel = outboxFilterSchema.shape.channel.parse(input.channel);
  return {
    success: false,
    filter: { to: input.to?.trim(), channel },
    message: parsed.error.issues[0]?.message ?? "Filtro inválido.",
  };
}

/** Query string of a filter, empty values left out: `to=923&channel=SMS`. */
export function outboxQueryString(filter: OutboxFilter): string {
  const params = new URLSearchParams();
  if (filter.to) params.set("to", filter.to);
  if (filter.channel) params.set("channel", filter.channel);
  return params.toString();
}

/** Link to the outbox page with a filter, e.g. from an account: `/outbox?to=%2B244923000111`. */
export function outboxHref(filter: OutboxFilter = {}): string {
  const query = outboxQueryString(filter);
  return query ? `${ROUTES.outbox}?${query}` : ROUTES.outbox;
}

/** Link of a channel tab, keeping the recipient typed. */
export function channelTabHref(to: string | undefined, channel: OutboxChannel | "all"): string {
  return outboxHref({ to, channel: channel === "all" ? undefined : channel });
}

/** Messages not in `seenIds`, in the order the backend lists them (newest first). */
export function unseenMessageIds(
  messages: readonly OutboxMessage[],
  seenIds: ReadonlySet<string>,
): string[] {
  return messages.filter((message) => !seenIds.has(message.id)).map((message) => message.id);
}

/** Clock difference between the backend and the console tolerated when matching a code. */
const CODE_CLOCK_SLACK_MS = 60_000;

/**
 * The newest SMS code sent since `since` (a list newest first, as the backend gives it): how the
 * simulators find the delivery code the backend sent to the recipient when the trip started.
 */
export function latestSmsCode(
  messages: readonly Pick<OutboxMessage, "channel" | "code" | "createdAt">[],
  since?: string,
): string | null {
  const from = since ? Date.parse(since) - CODE_CLOCK_SLACK_MS : Number.NEGATIVE_INFINITY;
  const message = messages.find(
    (candidate) =>
      candidate.channel === "SMS" &&
      candidate.code !== null &&
      Date.parse(candidate.createdAt) >= from,
  );
  return message?.code ?? null;
}
