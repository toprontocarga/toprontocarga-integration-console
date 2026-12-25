import "server-only";
import { z } from "zod";
import {
  supportConversationDetailSchema,
  supportConversationSummarySchema,
} from "@/features/support";
import { getErrorMessage } from "@/lib/api/errors";
import { personaRequest } from "@/lib/api/persona-client";
import type { DriverSupportResult } from "../types";

const conversationListSchema = z.array(supportConversationSummarySchema);

/**
 * The persona's latest support conversation with its messages (`GET driver/support/conversations`
 * and `/:id`, UC-MOT-34): what the driver app shows, to see support's replies arrive.
 */
export async function getDriverSupport(personaId: string): Promise<DriverSupportResult> {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: "driver/support/conversations?limit=10",
      schema: conversationListSchema,
    });
    const latest = [...data].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))[0];
    if (!latest) return { status: "ok", conversation: null };

    const detail = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/support/conversations/${encodeURIComponent(latest.id)}`,
      schema: supportConversationDetailSchema,
    });
    return { status: "ok", conversation: detail.data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}
