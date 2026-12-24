import type { ApiService } from "@/lib/api/services";
import type { ServiceHealthStatus } from "./types";

/** How often the overview and the top bar check the APIs again. */
export const API_HEALTH_REFRESH_MS = 15_000;

/** Above this the API counts as slow (shown in amber). */
export const SLOW_RESPONSE_MS = 1_500;

export const SERVICE_LABELS: Record<ApiService, { name: string; usedBy: string }> = {
  customer: { name: "Customer API", usedBy: "App do cliente" },
  driver: { name: "Driver API", usedBy: "App do motorista" },
  business: { name: "Business API", usedBy: "Portal da empresa" },
  admin: { name: "Admin API", usedBy: "Backoffice e esta consola" },
};

export const STATUS_LABELS: Record<ServiceHealthStatus, string> = {
  up: "Operacional",
  degraded: "Sem base de dados",
  down: "Indisponível",
};
