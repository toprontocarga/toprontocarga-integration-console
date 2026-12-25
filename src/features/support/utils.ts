import { ROUTES } from "@/constants/routes";
import type { BadgeVariant } from "@/components/ui/Badge";
import { SUPPORT_STATUS_VARIANTS } from "./constants";
import { supportQueueFilterSchema } from "./schemas/support.schema";
import type { SupportMessage, SupportQueueFilter } from "./types";

/** Page of one conversation. */
export function supportConversationHref(id: string): string {
  return `${ROUTES.support}/${encodeURIComponent(id)}`;
}

/** Support page with a filter. */
export function supportQueueHref(filter: SupportQueueFilter = {}): string {
  return filter.status ? `${ROUTES.support}?status=${filter.status}` : ROUTES.support;
}

/** Reads `?status=` of the support page; an unknown value is refused, not ignored. */
export function parseSupportFilter(input: {
  status?: string | undefined;
}):
  | { success: true; filter: SupportQueueFilter }
  | { success: false; filter: SupportQueueFilter; message: string } {
  const parsed = supportQueueFilterSchema.safeParse({ status: input.status || undefined });
  if (parsed.success) return { success: true, filter: parsed.data };
  return { success: false, filter: {}, message: "Estado de conversa desconhecido." };
}

export function supportStatusVariant(status: string): BadgeVariant {
  return SUPPORT_STATUS_VARIANTS[status] ?? "default";
}

/** Support writes on the right, the requester (driver, customer or company) on the left. */
export function supportMessageSide(message: SupportMessage): "support" | "requester" {
  return message.senderRole === "ADMIN" ? "support" : "requester";
}
