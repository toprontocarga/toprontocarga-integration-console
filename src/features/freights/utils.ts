import type { BadgeVariant } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import {
  CHAT_SENDER_LABELS,
  FREIGHT_STATUS_LABELS,
  FREIGHT_STATUS_VARIANTS,
  FREIGHT_STATUSES,
} from "./constants";
import type { FreightChatMessage, FreightFilter } from "./types";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** TP-20261224-AB12CD (current) and TRC-2026-AB12 (old), as the backend accepts them. */
const TRACKING_CODE_PATTERN = /^[A-Z]{2,4}-\d{4,8}-[A-Z0-9]{4,8}$/;

export const FREIGHT_REF_HINT = "Indica o código de seguimento (TP-...) ou o ID do frete.";

/**
 * A freight reference as the backend takes it: the id (UUID, lowercased) or the tracking code
 * (uppercased). Anything else is refused here, without a request.
 */
export function parseFreightRef(value: string | undefined): string | null {
  const reference = value?.trim() ?? "";
  if (UUID_PATTERN.test(reference)) return reference.toLowerCase();
  const code = reference.toUpperCase();
  return TRACKING_CODE_PATTERN.test(code) ? code : null;
}

export type FreightFilterParse =
  | { success: true; filter: FreightFilter }
  | { success: false; filter: FreightFilter; message: string };

/** Reads `?status=&userId=`: an unknown status is ignored, a malformed account id is refused. */
export function parseFreightFilter(input: {
  status?: string | undefined;
  userId?: string | undefined;
}): FreightFilterParse {
  const status = input.status?.trim().toLowerCase();
  const knownStatus = FREIGHT_STATUSES.some((item) => item.id === status) ? status : undefined;
  const userId = input.userId?.trim() || undefined;
  if (userId && !UUID_PATTERN.test(userId)) {
    return {
      success: false,
      filter: { status: knownStatus },
      message: "O ID da conta tem de ser um UUID.",
    };
  }
  return { success: true, filter: { status: knownStatus, userId: userId?.toLowerCase() } };
}

/** Link to the freights page with a filter. */
export function freightsHref(filter: FreightFilter = {}): string {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.userId) params.set("userId", filter.userId);
  const query = params.toString();
  return query ? `${ROUTES.freights}?${query}` : ROUTES.freights;
}

/** Page of one freight, by tracking code (readable in the URL) or id. */
export function freightHref(reference: string): string {
  return `${ROUTES.freights}/${encodeURIComponent(reference)}`;
}

export function freightStatusLabel(status: string): string {
  return FREIGHT_STATUS_LABELS[status] ?? status;
}

export function freightStatusVariant(status: string): BadgeVariant {
  return FREIGHT_STATUS_VARIANTS[status] ?? "default";
}

export type ChatSide = "customer" | "driver" | "system";

/** Where a chat line sits: status changes in the middle, the driver on the right. */
export function chatSide(message: Pick<FreightChatMessage, "type" | "senderRole">): ChatSide {
  if (message.type === "system") return "system";
  return message.senderRole === "driver" ? "driver" : "customer";
}

/** "Motorista · Bruno Mendes"; null for status changes. */
export function chatSenderText(
  message: Pick<FreightChatMessage, "type" | "senderRole" | "senderName">,
): string | null {
  if (message.type === "system") return null;
  const role = message.senderRole
    ? (CHAT_SENDER_LABELS[message.senderRole] ?? message.senderRole)
    : null;
  return [role, message.senderName].filter(Boolean).join(" · ") || null;
}

/** Text of a chat line: the message, or what was shared when it has no text. */
export function chatMessageText(message: FreightChatMessage): string {
  if (message.text) return message.text;
  if (message.type === "photo") return "Fotografia";
  if (message.location) {
    return `Localização: ${message.location.lat.toFixed(5)}, ${message.location.lng.toFixed(5)}`;
  }
  return "—";
}

/** "Rua A, Luanda (perto do mercado)": the address the driver reads. */
export function addressText(address: {
  street: string;
  city: string | null;
  referencePoint: string;
}): string {
  const line = [address.street, address.city].filter(Boolean).join(", ");
  return address.referencePoint ? `${line} (${address.referencePoint})` : line;
}
