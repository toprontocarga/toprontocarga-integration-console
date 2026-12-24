import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { adminUserSchema } from "@/lib/api/admin-auth.schema";
import { getErrorMessage } from "@/lib/api/errors";
import { apiRequest } from "@/lib/api/http-client";
import { API_SERVICES, type ApiService } from "@/lib/api/services";
import { logger } from "@/lib/logger";
import { backendHealthSchema } from "../schemas/api-health.schema";
import type { AdminSessionStatus, ApiHealthReport, ServiceHealth } from "../types";

/** A health check should answer fast; a slow API is reported as down, not waited for. */
const HEALTH_TIMEOUT_MS = 5_000;

async function checkService(service: ApiService): Promise<ServiceHealth> {
  const startedAt = performance.now();
  try {
    const { data } = await apiRequest({
      service,
      path: "health",
      schema: backendHealthSchema,
      timeoutMs: HEALTH_TIMEOUT_MS,
    });
    return {
      service,
      status: data.dbStatus === "OK" ? "up" : "degraded",
      latencyMs: Math.round(performance.now() - startedAt),
      uptimeSeconds: Math.round(data.uptime),
      error: data.dbStatus === "OK" ? null : "A API responde mas não chega à base de dados.",
    };
  } catch (error) {
    return {
      service,
      status: "down",
      latencyMs: null,
      uptimeSeconds: null,
      error: getErrorMessage(error),
    };
  }
}

/** Confirms on the backend that the service admin session works (`GET admin/auth/me`). */
async function checkAdminSession(): Promise<AdminSessionStatus> {
  try {
    const { data } = await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });
    return {
      status: "active",
      fullName: data.fullName,
      email: data.email,
      adminRole: data.adminRole,
    };
  } catch (error) {
    logger.error("Service admin session unavailable", error);
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** Health of the four APIs and of the service admin session, checked in parallel. */
export async function getApiHealth(): Promise<ApiHealthReport> {
  const [services, adminSession] = await Promise.all([
    Promise.all(API_SERVICES.map(checkService)),
    checkAdminSession(),
  ]);
  return { services, adminSession, checkedAt: new Date().toISOString() };
}
