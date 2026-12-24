import type { ApprovalQueueId, ApprovalQueues, QueueResult } from "./types";

/** The list behind each tab; driver KYC counts the flagged documents, the only list there is. */
export function queueResultFor(
  queues: ApprovalQueues,
  queue: ApprovalQueueId,
): QueueResult<unknown> {
  switch (queue) {
    case "customer-kyc":
      return queues.customerKyc;
    case "driver-kyc":
      return queues.flaggedDriverDocuments;
    case "vehicles":
      return queues.vehicles;
    case "companies":
      return queues.companies;
    case "withdrawals":
      return queues.withdrawals;
  }
}

/** Tab badge: how many items wait, "!" when the queue failed, nothing when it is empty. */
export function queueBadge(result: QueueResult<unknown>): number | string | undefined {
  if (result.status === "error") return "!";
  return result.items.length > 0 ? result.items.length : undefined;
}
