import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { DISPUTE_LIST_LIMIT } from "../constants";
import { disputeListSchema, disputeSchema } from "../schemas/dispute.schema";
import type { DisputeListResult, DisputeLookupResult } from "../types";
import { parseDisputeFilter } from "../utils";

const disputeIdSchema = z.uuid();

/**
 * Support's queue of tickets (`GET admin/disputes`): high priority first, then the oldest. Open to
 * SUPER_ADMIN and SUPPORT; the service admin is SUPER_ADMIN.
 */
export async function listDisputes(input: {
  status?: string | undefined;
}): Promise<DisputeListResult> {
  const parsed = parseDisputeFilter(input);
  if (!parsed.success) return { status: "invalid", message: parsed.message };

  const params = new URLSearchParams({ limit: String(DISPUTE_LIST_LIMIT) });
  if (parsed.filter.status) params.set("status", parsed.filter.status);
  try {
    const { data } = await adminRequest({
      path: `admin/disputes?${params.toString()}`,
      schema: disputeListSchema,
    });
    return { status: "ok", disputes: data.disputes, total: data.total };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** One ticket with its evidence and status history (`GET admin/disputes/:id`). */
export async function getDispute(id: string): Promise<DisputeLookupResult> {
  const disputeId = disputeIdSchema.safeParse(id);
  if (!disputeId.success) return { status: "not-found" };

  try {
    const { data } = await adminRequest({
      path: `admin/disputes/${encodeURIComponent(disputeId.data)}`,
      schema: disputeSchema,
    });
    return { status: "ok", dispute: data };
  } catch (error) {
    if (isApiError(error) && error.status === 404) return { status: "not-found" };
    return { status: "error", message: getErrorMessage(error) };
  }
}
