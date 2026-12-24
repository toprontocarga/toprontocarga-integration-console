import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  ApprovalQueueTabs,
  ApprovalQueueView,
  getApprovalQueues,
  getDriverKycCandidates,
  parseApprovalQueue,
} from "@/features/approvals";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Aprovações" };

interface ApprovalsPageProps {
  searchParams: Promise<{ queue?: SearchParamValue; q?: SearchParamValue }>;
}

export default async function ApprovalsPage({ searchParams }: Readonly<ApprovalsPageProps>) {
  const params = await searchParams;
  const queue = parseApprovalQueue(firstParam(params.queue));
  const [queues, driverSearch] = await Promise.all([
    getApprovalQueues(),
    queue === "driver-kyc" ? getDriverKycCandidates(firstParam(params.q)) : null,
  ]);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Aprovações"
        description="As mesmas filas do backoffice: cada decisão chama a rota real, e as apps veem o resultado."
      />
      <ApprovalQueueTabs queues={queues} activeQueue={queue} />
      <ApprovalQueueView queue={queue} queues={queues} driverSearch={driverSearch} />
    </div>
  );
}
