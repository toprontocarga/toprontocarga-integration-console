import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { logger } from "@/lib/logger";
import { OUTBOX_LIMIT } from "../constants";
import { outboxMessageListSchema } from "../schemas/outbox.schema";
import type { OutboxResult } from "../types";
import { outboxQueryString, parseOutboxFilter } from "../utils";

/**
 * Last SMS and emails the backend sent, through `GET admin/dev/outbox` (dev tools, SUPER_ADMIN).
 * Used by the page (first render) and by the Route Handler the page polls.
 */
export async function getOutboxMessages(input: {
  to?: string | undefined;
  channel?: string | undefined;
}): Promise<OutboxResult> {
  const parsed = parseOutboxFilter(input);
  if (!parsed.success) return { status: "invalid", message: parsed.message };

  const query = outboxQueryString(parsed.filter);
  const limit = `limit=${OUTBOX_LIMIT}`;
  try {
    const { data } = await adminRequest({
      path: `admin/dev/outbox?${query ? `${query}&${limit}` : limit}`,
      schema: outboxMessageListSchema,
    });
    return { status: "ok", messages: data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    logger.error("Outbox unavailable", error);
    return { status: "error", message: getErrorMessage(error) };
  }
}
