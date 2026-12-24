import type { ApiHealthReport, ServiceHealthStatus } from "./types";

export interface ApiHealthSummary {
  /** `up` only when every API is up and the admin session works. */
  overall: ServiceHealthStatus;
  upCount: number;
  total: number;
}

export function summarizeApiHealth(report: ApiHealthReport): ApiHealthSummary {
  const upCount = report.services.filter((service) => service.status === "up").length;
  const total = report.services.length;
  const anyDown = report.services.some((service) => service.status === "down");

  let overall: ServiceHealthStatus = "degraded";
  if (anyDown) overall = "down";
  else if (upCount === total && report.adminSession.status === "active") overall = "up";

  return { overall, upCount, total };
}

/** Uptime for display: "45 s", "12 min", "5 h 3 min", "2 d 4 h". */
export function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);

  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  if (minutes > 0) return `${minutes} min`;
  return `${Math.max(0, Math.floor(totalSeconds))} s`;
}
