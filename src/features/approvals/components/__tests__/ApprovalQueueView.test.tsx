import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApprovalQueueView } from "@/features/approvals/components/ApprovalQueueView";
import { parseApprovalQueue } from "@/features/approvals/constants";
import type { ApprovalQueues } from "@/features/approvals/types";

const emptyQueues: ApprovalQueues = {
  customerKyc: { status: "ok", items: [] },
  flaggedDriverDocuments: { status: "ok", items: [] },
  vehicles: { status: "ok", items: [] },
  companies: { status: "ok", items: [] },
  withdrawals: { status: "ok", items: [] },
};

describe("parseApprovalQueue", () => {
  it("falls back to customer KYC for unknown values", () => {
    expect(parseApprovalQueue("vehicles")).toBe("vehicles");
    expect(parseApprovalQueue("nope")).toBe("customer-kyc");
    expect(parseApprovalQueue(undefined)).toBe("customer-kyc");
  });
});

describe("ApprovalQueueView", () => {
  it.each([
    ["customer-kyc", "Nenhum KYC de cliente à espera de revisão."],
    ["vehicles", "Nenhum veículo à espera de verificação."],
    ["companies", "Nenhuma empresa à espera de aprovação."],
    ["withdrawals", "Nenhum levantamento à espera de aprovação."],
    ["driver-kyc", "Nenhum documento de motorista sinalizado."],
  ] as const)("renders the %s queue", (queue, emptyText) => {
    render(<ApprovalQueueView queue={queue} queues={emptyQueues} driverSearch={null} />);
    expect(screen.getByText(emptyText)).toBeInTheDocument();
  });
});
