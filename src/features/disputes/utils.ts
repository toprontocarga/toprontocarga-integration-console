import type { BadgeVariant } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import {
  DISPUTE_RESOLUTION_LABELS,
  DISPUTE_STATUS_LABELS,
  DISPUTE_STATUS_VARIANTS,
  DISPUTE_TRANSITIONS,
  DISPUTE_TYPE_LABELS,
  type DisputeStatusId,
} from "./constants";
import { disputeFilterSchema } from "./schemas/dispute.schema";
import type { DisputeFilter } from "./types";

export function disputeHref(id: string): string {
  return `${ROUTES.disputes}/${encodeURIComponent(id)}`;
}

export function disputesHref(filter: DisputeFilter = {}): string {
  return filter.status ? `${ROUTES.disputes}?status=${filter.status}` : ROUTES.disputes;
}

/** Reads `?status=` of the disputes page; an unknown value is refused, not ignored. */
export function parseDisputeFilter(input: {
  status?: string | undefined;
}):
  | { success: true; filter: DisputeFilter }
  | { success: false; filter: DisputeFilter; message: string } {
  const parsed = disputeFilterSchema.safeParse({ status: input.status || undefined });
  if (parsed.success) return { success: true, filter: parsed.data };
  return { success: false, filter: {}, message: "Estado de ticket desconhecido." };
}

export const disputeStatusLabel = (status: string) => DISPUTE_STATUS_LABELS[status] ?? status;
export const disputeTypeLabel = (type: string) => DISPUTE_TYPE_LABELS[type] ?? type;
export const disputeResolutionLabel = (resolution: string) =>
  DISPUTE_RESOLUTION_LABELS[resolution] ?? resolution;

export function disputeStatusVariant(status: string): BadgeVariant {
  return DISPUTE_STATUS_VARIANTS[status] ?? "default";
}

/** States support can move the ticket to from where it is now. */
export function nextDisputeStatuses(status: string): readonly DisputeStatusId[] {
  return DISPUTE_TRANSITIONS[status] ?? [];
}
