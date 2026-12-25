import type { z } from "zod";
import type {
  supportConversationDetailSchema,
  supportConversationSummarySchema,
  supportMessageSchema,
  supportRealtimeMessageSchema,
} from "./schemas/support.schema";
import type { SupportStatusId } from "./constants";

export type SupportMessage = z.infer<typeof supportMessageSchema>;
export type SupportConversationSummary = z.infer<typeof supportConversationSummarySchema>;
export type SupportConversationDetail = z.infer<typeof supportConversationDetailSchema>;
export type SupportRealtimeMessage = z.infer<typeof supportRealtimeMessageSchema>;

/** Filter of the support page (`?status=`). */
export interface SupportQueueFilter {
  status?: SupportStatusId;
}

export type SupportQueueResult =
  | { status: "ok"; conversations: SupportConversationSummary[]; total: number }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export type SupportConversationResult =
  | { status: "ok"; conversation: SupportConversationDetail }
  | { status: "not-found" }
  | { status: "error"; message: string };

/**
 * State of the server's link to the `/support` gateway, as the browser sees it: `connecting`
 * until the gateway accepts the service admin, `down` while it is unreachable or refused.
 */
export type SupportLinkStatus = "connecting" | "live" | "down";

/** What the server pushes to the browser for each gateway event. */
export type SupportLiveEvent =
  | { type: "queue_new"; conversation: SupportConversationSummary }
  | { type: "message"; payload: SupportRealtimeMessage };
