import type { z } from "zod";
import type {
  adminSessionStatusSchema,
  apiHealthReportSchema,
  serviceHealthSchema,
  serviceHealthStatusSchema,
} from "./schemas/api-health.schema";

export type ServiceHealthStatus = z.infer<typeof serviceHealthStatusSchema>;
export type ServiceHealth = z.infer<typeof serviceHealthSchema>;
export type AdminSessionStatus = z.infer<typeof adminSessionStatusSchema>;
export type ApiHealthReport = z.infer<typeof apiHealthReportSchema>;
