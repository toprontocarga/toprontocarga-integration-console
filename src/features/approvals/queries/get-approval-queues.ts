import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import {
  flaggedDriverDocumentSchema,
  pendingCompanySchema,
  pendingCustomerKycSchema,
  pendingVehicleSchema,
  withdrawalSchema,
} from "../schemas/queues.schema";
import type { ApprovalQueues, QueueResult } from "../types";

async function loadQueue<T>(path: string, itemSchema: z.ZodType<T>): Promise<QueueResult<T>> {
  try {
    const { data } = await adminRequest({ path, schema: z.array(itemSchema) });
    return { status: "ok", items: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/**
 * Every approval queue, fetched in parallel on each visit: the page needs all the counts for its
 * tabs, and a queue that fails shows its own error without hiding the others.
 */
export async function getApprovalQueues(): Promise<ApprovalQueues> {
  const [customerKyc, flaggedDriverDocuments, vehicles, companies, withdrawals] = await Promise.all(
    [
      loadQueue("admin/customers/kyc/pending", pendingCustomerKycSchema),
      loadQueue("admin/drivers/documents/manual-review", flaggedDriverDocumentSchema),
      loadQueue("admin/drivers/vehicles/pending-verification", pendingVehicleSchema),
      loadQueue("admin/companies/pending", pendingCompanySchema),
      loadQueue("admin/payments/withdrawals/pending", withdrawalSchema),
    ],
  );
  return { customerKyc, flaggedDriverDocuments, vehicles, companies, withdrawals };
}
