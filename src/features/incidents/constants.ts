import type { BadgeVariant } from "@/components/ui/Badge";

export const INCIDENT_STATUS_IDS = ["OPEN", "IN_PROGRESS", "RESOLVED", "CANCELLED"] as const;
export const INCIDENT_SEVERITY_IDS = ["HIGH", "MEDIUM", "LOW"] as const;

export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em tratamento",
  RESOLVED: "Resolvido",
  CANCELLED: "Cancelado",
};

export const INCIDENT_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  CANCELLED: "default",
};

export const INCIDENT_SEVERITY_LABELS: Record<string, string> = {
  HIGH: "Alta",
  MEDIUM: "Média",
  LOW: "Baixa",
};

export const INCIDENT_SEVERITY_VARIANTS: Record<string, BadgeVariant> = {
  HIGH: "error",
  MEDIUM: "warning",
  LOW: "default",
};

/** What the driver reported (UC-MOT-22). */
export const INCIDENT_TYPE_LABELS: Record<string, string> = {
  ACCIDENT: "Acidente",
  BREAKDOWN: "Avaria",
  THEFT: "Roubo",
  THEFT_ATTEMPT: "Tentativa de roubo",
  MECHANICAL_ISSUES: "Problemas mecânicos",
  DAMAGED_GOODS: "Mercadoria danificada",
  ABSENT_CUSTOMER: "Cliente ausente",
  BLOCKED_ROAD: "Estrada bloqueada",
  DOCUMENTATION_ISSUES: "Problemas de documentação",
  OTHER: "Outros",
};

/** Values of the emergency filter (`?emergency=`). */
export const INCIDENT_EMERGENCY_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "true", label: "Só emergências" },
  { value: "false", label: "Sem emergência" },
] as const;
