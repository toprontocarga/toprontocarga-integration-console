import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { FREIGHT_LIST_LIMIT } from "../constants";
import { freightSummaryListSchema } from "../schemas/freight.schema";
import type { FreightListResult } from "../types";
import { parseFreightFilter } from "../utils";

/**
 * Most recently updated freights, of every account or of one (as sender or as driver), through
 * `GET admin/dev/freights` (dev tools).
 */
export async function listFreights(input: {
  status?: string | undefined;
  userId?: string | undefined;
}): Promise<FreightListResult> {
  const parsed = parseFreightFilter(input);
  if (!parsed.success) return { status: "invalid", message: parsed.message };

  const params = new URLSearchParams({ limit: String(FREIGHT_LIST_LIMIT) });
  if (parsed.filter.status) params.set("status", parsed.filter.status);
  if (parsed.filter.userId) params.set("userId", parsed.filter.userId);
  try {
    const { data } = await adminRequest({
      path: `admin/dev/freights?${params.toString()}`,
      schema: freightSummaryListSchema,
    });
    return { status: "ok", freights: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}
