import type { BadgeVariant } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import {
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_SEVERITY_VARIANTS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_VARIANTS,
  INCIDENT_TYPE_LABELS,
} from "./constants";
import { incidentFilterSchema } from "./schemas/incident.schema";
import type { IncidentFilter } from "./types";

export function incidentHref(id: string): string {
  return `${ROUTES.incidents}/${encodeURIComponent(id)}`;
}

/** Reads the filter of the incidents page; an unknown value is refused, not ignored. */
export function parseIncidentFilter(input: {
  status?: string | undefined;
  severity?: string | undefined;
  emergency?: string | undefined;
}):
  | { success: true; filter: IncidentFilter }
  | { success: false; filter: IncidentFilter; message: string } {
  const parsed = incidentFilterSchema.safeParse({
    status: input.status || undefined,
    severity: input.severity || undefined,
    emergency: input.emergency || undefined,
  });
  if (parsed.success) return { success: true, filter: parsed.data };
  return { success: false, filter: {}, message: "Filtro de incidentes desconhecido." };
}

/** Query string of `GET admin/incidents` for a filter (`isEmergency` in the backend). */
export function incidentQueryString(filter: IncidentFilter): string {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.severity) params.set("severity", filter.severity);
  if (filter.emergency) params.set("isEmergency", filter.emergency);
  return params.toString();
}

export const incidentStatusLabel = (status: string) => INCIDENT_STATUS_LABELS[status] ?? status;
export const incidentSeverityLabel = (severity: string) =>
  INCIDENT_SEVERITY_LABELS[severity] ?? severity;
export const incidentTypeLabel = (type: string) => INCIDENT_TYPE_LABELS[type] ?? type;

export function incidentStatusVariant(status: string): BadgeVariant {
  return INCIDENT_STATUS_VARIANTS[status] ?? "default";
}

export function incidentSeverityVariant(severity: string): BadgeVariant {
  return INCIDENT_SEVERITY_VARIANTS[severity] ?? "default";
}
