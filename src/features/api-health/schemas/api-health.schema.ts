import { z } from "zod";
import { API_SERVICES } from "@/lib/api/services";

/** `GET /api/v1/health` of each backend API (public route). */
export const backendHealthSchema = z.object({
  dbStatus: z.string(),
  timestamp: z.string(),
  uptime: z.number(),
});

/**
 * - `up`: the API answers and reaches its database;
 * - `degraded`: the API answers but its database does not;
 * - `down`: no valid answer.
 */
export const serviceHealthStatusSchema = z.enum(["up", "degraded", "down"]);

export const serviceHealthSchema = z.object({
  service: z.enum(API_SERVICES),
  status: serviceHealthStatusSchema,
  latencyMs: z.number().nullable(),
  uptimeSeconds: z.number().nullable(),
  error: z.string().nullable(),
});

export const adminSessionStatusSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("active"),
    fullName: z.string(),
    email: z.string(),
    adminRole: z.string().nullable(),
  }),
  z.object({ status: z.literal("error"), message: z.string() }),
]);

/** Body of the console's `GET /api/api-health`, read by the polling hook. */
export const apiHealthReportSchema = z.object({
  services: z.array(serviceHealthSchema),
  adminSession: adminSessionStatusSchema,
  checkedAt: z.string(),
});
