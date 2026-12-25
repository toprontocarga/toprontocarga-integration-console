import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { SUPPORT_QUEUE_LIMIT } from "../constants";
import { supportConversationDetailSchema, supportQueueBodySchema } from "../schemas/support.schema";
import type { SupportConversationResult, SupportQueueResult } from "../types";
import { parseSupportFilter } from "../utils";

const conversationIdSchema = z.uuid();

/**
 * Support queue (`GET admin/support/conversations`, UC-ADM-22): high priority first, then the
 * oldest. The service admin is SUPER_ADMIN, one of the profiles that answer the queue.
 */
export async function listSupportQueue(input: {
  status?: string | undefined;
}): Promise<SupportQueueResult> {
  const parsed = parseSupportFilter(input);
  if (!parsed.success) return { status: "invalid", message: parsed.message };

  const params = new URLSearchParams({ limit: String(SUPPORT_QUEUE_LIMIT) });
  if (parsed.filter.status) params.set("status", parsed.filter.status);
  try {
    const { data } = await adminRequest({
      path: `admin/support/conversations?${params.toString()}`,
      schema: supportQueueBodySchema,
      envelope: false,
    });
    return {
      status: "ok",
      conversations: data.data,
      total: data.meta?.total ?? data.data.length,
    };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** One conversation with every message, oldest first (`GET admin/support/conversations/:id`). */
export async function getSupportConversation(id: string): Promise<SupportConversationResult> {
  const conversationId = conversationIdSchema.safeParse(id);
  if (!conversationId.success) return { status: "not-found" };

  try {
    const { data } = await adminRequest({
      path: `admin/support/conversations/${encodeURIComponent(conversationId.data)}`,
      schema: supportConversationDetailSchema,
    });
    return { status: "ok", conversation: data };
  } catch (error) {
    if (isApiError(error) && error.status === 404) return { status: "not-found" };
    return { status: "error", message: getErrorMessage(error) };
  }
}
