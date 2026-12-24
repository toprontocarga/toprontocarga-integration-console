import type { z } from "zod";
import type { DevUser } from "@/features/users";
import type { APPROVAL_QUEUES } from "./constants";
import type {
  flaggedDriverDocumentSchema,
  identityUniquenessSchema,
  pendingCompanySchema,
  pendingCustomerKycSchema,
  pendingVehicleSchema,
  withdrawalSchema,
} from "./schemas/queues.schema";

export type ApprovalQueueId = (typeof APPROVAL_QUEUES)[number]["id"];

export type PendingCustomerKyc = z.infer<typeof pendingCustomerKycSchema>;
export type PendingVehicle = z.infer<typeof pendingVehicleSchema>;
export type PendingCompany = z.infer<typeof pendingCompanySchema>;
export type Withdrawal = z.infer<typeof withdrawalSchema>;
export type FlaggedDriverDocument = z.infer<typeof flaggedDriverDocumentSchema>;
export type IdentityUniqueness = z.infer<typeof identityUniquenessSchema>;

/** One queue as the page received it: a failing route shows its error without hiding the others. */
export type QueueResult<T> = { status: "ok"; items: T[] } | { status: "error"; message: string };

export interface ApprovalQueues {
  customerKyc: QueueResult<PendingCustomerKyc>;
  /** The backend has no list of drivers awaiting KYC; these flagged documents are the closest. */
  flaggedDriverDocuments: QueueResult<FlaggedDriverDocument>;
  vehicles: QueueResult<PendingVehicle>;
  companies: QueueResult<PendingCompany>;
  withdrawals: QueueResult<Withdrawal>;
}

/** A driver found by the search, with the ID card check the KYC decision depends on. */
export interface DriverKycCandidate {
  user: DevUser;
  uniqueness: { status: "ok"; value: IdentityUniqueness } | { status: "error"; message: string };
}
