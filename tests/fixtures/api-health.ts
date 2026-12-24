import type { AdminSessionStatus, ApiHealthReport, ServiceHealth } from "@/features/api-health";
import { API_SERVICES, type ApiService } from "@/lib/api/services";

interface ReportOverrides {
  statuses?: Partial<Record<ApiService, ServiceHealth["status"]>>;
  adminSession?: AdminSessionStatus;
}

/** Health report with every API up, changed where a test needs it. */
export function buildReport(overrides: ReportOverrides = {}): ApiHealthReport {
  return {
    services: API_SERVICES.map((service) => {
      const status = overrides.statuses?.[service] ?? "up";
      return {
        service,
        status,
        latencyMs: status === "down" ? null : 42,
        uptimeSeconds: status === "down" ? null : 3_600,
        error: status === "down" ? `Não foi possível contactar a API ${service}.` : null,
      };
    }),
    adminSession: overrides.adminSession ?? {
      status: "active",
      fullName: "Consola Integração",
      email: "consola@topronto.ao",
      adminRole: "SUPER_ADMIN",
    },
    checkedAt: "2026-12-24T13:05:09.000Z",
  };
}
