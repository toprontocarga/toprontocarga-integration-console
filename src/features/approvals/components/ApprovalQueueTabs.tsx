import { LinkTabs } from "@/components/ui/LinkTabs";
import { ROUTES } from "@/constants/routes";
import { APPROVAL_QUEUES } from "../constants";
import type { ApprovalQueueId, ApprovalQueues } from "../types";
import { queueBadge, queueResultFor } from "../utils";

export interface ApprovalQueueTabsProps {
  queues: ApprovalQueues;
  activeQueue: ApprovalQueueId;
}

/** One tab per queue, with the number of items waiting in each. */
export function ApprovalQueueTabs({ queues, activeQueue }: Readonly<ApprovalQueueTabsProps>) {
  const tabs = APPROVAL_QUEUES.map((queue) => ({
    id: queue.id,
    label: queue.label,
    href: `${ROUTES.approvals}?queue=${queue.id}`,
    badge: queueBadge(queueResultFor(queues, queue.id)),
  }));
  return <LinkTabs tabs={tabs} activeTab={activeQueue} label="Filas de aprovação" />;
}
