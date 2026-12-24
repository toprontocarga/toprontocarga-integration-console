import type { ApprovalQueueId } from "./types";

/** Tabs of the approvals page, in the order the apps' teams meet them. */
export const APPROVAL_QUEUES = [
  { id: "customer-kyc", label: "KYC de clientes" },
  { id: "driver-kyc", label: "KYC de motoristas" },
  { id: "vehicles", label: "Veículos" },
  { id: "companies", label: "Empresas" },
  { id: "withdrawals", label: "Levantamentos" },
] as const;

export const DEFAULT_APPROVAL_QUEUE: ApprovalQueueId = "customer-kyc";

export function parseApprovalQueue(value: string | string[] | undefined): ApprovalQueueId {
  const queue = APPROVAL_QUEUES.find((item) => item.id === value);
  return queue?.id ?? DEFAULT_APPROVAL_QUEUE;
}

/** Withdrawal destination methods (`WithdrawalDestinationMethod`). */
export const WITHDRAWAL_METHOD_LABELS: Readonly<Record<string, string>> = {
  MULTICAIXA_EXPRESS: "Multicaixa Express",
  BANK_TRANSFER: "Transferência bancária",
};

/** Status of a driver's latest verification that lets `kyc/approve` (the normal path) succeed. */
export const DRIVER_KYC_APPROVABLE_STATUS = "APPROVED";
