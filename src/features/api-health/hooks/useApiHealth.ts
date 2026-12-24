"use client";

import { useQuery } from "@tanstack/react-query";
import { API_HEALTH_REFRESH_MS } from "../constants";
import { apiHealthReportSchema } from "../schemas/api-health.schema";
import type { ApiHealthReport } from "../types";

export const API_HEALTH_QUERY_KEY = ["api-health"] as const;

async function fetchApiHealth(): Promise<ApiHealthReport> {
  const response = await fetch("/api/api-health", { cache: "no-store" });
  if (!response.ok) throw new Error("Não foi possível verificar a saúde das APIs.");
  return apiHealthReportSchema.parse(await response.json());
}

/**
 * Health report kept fresh by polling the console's Route Handler. Every component using it
 * shares one query, so the overview and the top bar trigger a single check.
 */
export function useApiHealth(initialReport?: ApiHealthReport) {
  return useQuery({
    queryKey: API_HEALTH_QUERY_KEY,
    queryFn: fetchApiHealth,
    initialData: initialReport,
    initialDataUpdatedAt: initialReport ? Date.parse(initialReport.checkedAt) : undefined,
    refetchInterval: API_HEALTH_REFRESH_MS,
    staleTime: API_HEALTH_REFRESH_MS,
  });
}
