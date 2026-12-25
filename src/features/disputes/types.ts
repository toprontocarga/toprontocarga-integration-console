import type { z } from "zod";
import type { DisputeStatusId } from "./constants";
import type { disputeSchema } from "./schemas/dispute.schema";

export type Dispute = z.infer<typeof disputeSchema>;

/** Filter of the disputes page (`?status=`). */
export interface DisputeFilter {
  status?: DisputeStatusId;
}

export type DisputeListResult =
  | { status: "ok"; disputes: Dispute[]; total: number }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export type DisputeLookupResult =
  | { status: "ok"; dispute: Dispute }
  | { status: "not-found" }
  | { status: "error"; message: string };
