import type { BadgeVariant } from "@/components/ui/Badge";

/** States of a dispute ticket (UC-CLI-31, UC-CLI-32, UC-ADM-15). */
export const DISPUTE_STATUS_IDS = ["OPEN", "IN_REVIEW", "RESOLVED"] as const;

export type DisputeStatusId = (typeof DISPUTE_STATUS_IDS)[number];

export const DISPUTE_STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberto",
  IN_REVIEW: "Em análise",
  RESOLVED: "Resolvido",
};

export const DISPUTE_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  OPEN: "warning",
  IN_REVIEW: "info",
  RESOLVED: "success",
};

/** Filter tabs of the list, in the order of the ticket's life. */
export const DISPUTE_STATUS_TABS: readonly { id: DisputeStatusId; label: string }[] = [
  { id: "OPEN", label: "Abertos" },
  { id: "IN_REVIEW", label: "Em análise" },
  { id: "RESOLVED", label: "Resolvidos" },
];

/**
 * Where support can take a ticket from each state (`ALLOWED_STATUS_TRANSITIONS` of the backend):
 * a resolved ticket is final.
 */
export const DISPUTE_TRANSITIONS: Record<string, readonly DisputeStatusId[]> = {
  OPEN: ["IN_REVIEW", "RESOLVED"],
  IN_REVIEW: ["RESOLVED"],
  RESOLVED: [],
};

/** UC-CLI-31 step 2: what the customer reported. */
export const DISPUTE_TYPE_LABELS: Record<string, string> = {
  DAMAGED_GOODS: "Mercadoria danificada",
  INCOMPLETE_DELIVERY: "Entrega incompleta",
  WRONG_LOCATION: "Local errado",
  LATE_DELIVERY: "Entrega atrasada",
  DRIVER_CONDUCT: "Conduta do motorista",
  OVERCHARGE: "Cobrança a mais",
  OTHER: "Outro",
};

/** UC-CLI-31 step 3: what the customer would like; the decision is support's. */
export const DISPUTE_RESOLUTION_LABELS: Record<string, string> = {
  FULL_REFUND: "Reembolso total",
  PARTIAL_REFUND: "Reembolso parcial",
  REPORT_ONLY: "Só reportar",
};

/** Same limit as the backend (`DISPUTE_RESOLUTION_NOTE_MAX_LENGTH`). */
export const DISPUTE_NOTE_MAX_LENGTH = 2000;

/** Tickets per page of the list (the backend allows up to 50). */
export const DISPUTE_LIST_LIMIT = 50;
