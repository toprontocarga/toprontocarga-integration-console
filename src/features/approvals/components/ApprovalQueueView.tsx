import type { DriverKycSearch } from "../queries/get-driver-kyc-candidates";
import type { ApprovalQueueId, ApprovalQueues } from "../types";
import { CompanyQueue } from "./CompanyQueue";
import { CustomerKycQueue } from "./CustomerKycQueue";
import { DriverKycQueue } from "./DriverKycQueue";
import { VehicleQueue } from "./VehicleQueue";
import { WithdrawalQueue } from "./WithdrawalQueue";

export interface ApprovalQueueViewProps {
  queue: ApprovalQueueId;
  queues: ApprovalQueues;
  /** Only for the driver KYC tab, which works from a search. */
  driverSearch: DriverKycSearch | null;
}

/** The active queue's items and decisions. */
export function ApprovalQueueView({
  queue,
  queues,
  driverSearch,
}: Readonly<ApprovalQueueViewProps>) {
  switch (queue) {
    case "customer-kyc":
      return <CustomerKycQueue result={queues.customerKyc} />;
    case "driver-kyc":
      return (
        <DriverKycQueue
          flagged={queues.flaggedDriverDocuments}
          driverSearch={driverSearch ?? { search: { status: "idle" }, candidates: [] }}
        />
      );
    case "vehicles":
      return <VehicleQueue result={queues.vehicles} />;
    case "companies":
      return <CompanyQueue result={queues.companies} />;
    case "withdrawals":
      return <WithdrawalQueue result={queues.withdrawals} />;
  }
}
