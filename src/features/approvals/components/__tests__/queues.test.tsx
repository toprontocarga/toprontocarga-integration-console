import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApprovalQueueTabs } from "@/features/approvals/components/ApprovalQueueTabs";
import { CompanyQueue } from "@/features/approvals/components/CompanyQueue";
import { CustomerKycQueue } from "@/features/approvals/components/CustomerKycQueue";
import { VehicleQueue } from "@/features/approvals/components/VehicleQueue";
import { WithdrawalQueue } from "@/features/approvals/components/WithdrawalQueue";
import type { ApprovalQueues, PendingCustomerKyc, Withdrawal } from "@/features/approvals/types";

const plain = (text: string | null) => (text ?? "").replace(/\s/g, " ");

const kyc: PendingCustomerKyc = {
  verificationId: "v-1",
  userId: "user-1",
  customerName: "Ana Lopes",
  documentTypeCode: "BI",
  documentNumber: "004567890LA041",
  frontPhotoUrl: "https://files.example.test/front.jpg",
  backPhotoUrl: null,
  selfieUrl: "storage/key-without-url",
  submittedAt: "2026-12-24T09:30:00.000Z",
};

const withdrawal: Withdrawal = {
  id: "w-1",
  amountCents: 25_000_000,
  feeCents: 50_000,
  totalDebitCents: 25_050_000,
  destination: { method: "BANK_TRANSFER", account: "AO** 1234", holderName: "Ana Lopes" },
  status: "PENDING_APPROVAL",
  failureReason: null,
  estimatedArrivalAt: null,
  createdAt: "2026-12-24T09:30:00.000Z",
};

describe("CustomerKycQueue", () => {
  it("shows who is waiting, the files that open and the decision", () => {
    render(<CustomerKycQueue result={{ status: "ok", items: [kyc] }} />);

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Lopes")).toBeInTheDocument();
    expect(within(item).getByText("BI · 004567890LA041")).toBeInTheDocument();
    expect(within(item).getByRole("link", { name: "Frente do documento" })).toHaveAttribute(
      "href",
      kyc.frontPhotoUrl,
    );
    // Values that are not web addresses are not offered as links
    expect(within(item).queryByRole("link", { name: "Selfie" })).not.toBeInTheDocument();
    expect(within(item).getByRole("button", { name: "Aprovar: KYC de Ana Lopes" })).toBeEnabled();
  });

  it("says when the queue is empty or failed", () => {
    const { rerender } = render(<CustomerKycQueue result={{ status: "ok", items: [] }} />);
    expect(screen.getByText("Nenhum KYC de cliente à espera de revisão.")).toBeInTheDocument();

    rerender(<CustomerKycQueue result={{ status: "error", message: "Sem ligação." }} />);
    expect(screen.getByText("Não foi possível carregar a fila")).toBeInTheDocument();
    expect(screen.getByText("Sem ligação.")).toBeInTheDocument();
  });
});

describe("WithdrawalQueue", () => {
  it("shows the amounts in kwanzas and the masked destination", () => {
    render(<WithdrawalQueue result={{ status: "ok", items: [withdrawal] }} />);

    expect(plain(screen.getByText(/^250 000,00/).textContent)).toBe("250 000,00 Kz");
    expect(
      screen.getByText(/Transferência bancária · AO\*\* 1234 · Ana Lopes/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Recusar: levantamento de 250.000,00.Kz/ }),
    ).toBeInTheDocument();
  });
});

describe("VehicleQueue and CompanyQueue", () => {
  it("describe what is being verified", () => {
    render(
      <>
        <VehicleQueue
          result={{
            status: "ok",
            items: [
              {
                id: "veh-1",
                driverId: "drv-1",
                plate: "LD-12-34-AB",
                capacityKg: 1500,
                brand: "Toyota",
                model: "Hiace",
                color: null,
                year: 2019,
                photoUrls: [],
                updatedAt: "2026-12-24T09:30:00.000Z",
              },
            ],
          }}
        />
        <CompanyQueue
          result={{
            status: "ok",
            items: [
              {
                company: {
                  id: "co-1",
                  nif: "5417000000",
                  name: "Transportes Kianda",
                  businessType: null,
                  location: null,
                  createdAt: "2026-12-24T09:30:00.000Z",
                },
                members: [],
                documents: [
                  { id: "d1", fileUrl: "https://x.test/a.pdf", status: "PENDING", uploadedAt: "" },
                  { id: "d2", fileUrl: "https://x.test/b.pdf", status: "APPROVED", uploadedAt: "" },
                ],
              },
            ],
          }}
        />
      </>,
    );

    expect(screen.getByText("Toyota · Hiace · 2019")).toBeInTheDocument();
    expect(screen.getByText("1 documento pendente")).toBeInTheDocument();
    expect(screen.getByText("NIF 5417000000")).toBeInTheDocument();
  });
});

describe("ApprovalQueueTabs", () => {
  it("counts what waits in each queue and flags a failed one", () => {
    const queues: ApprovalQueues = {
      customerKyc: { status: "ok", items: [kyc] },
      flaggedDriverDocuments: { status: "ok", items: [] },
      vehicles: { status: "error", message: "x" },
      companies: { status: "ok", items: [] },
      withdrawals: { status: "ok", items: [withdrawal, withdrawal] },
    };
    render(<ApprovalQueueTabs queues={queues} activeQueue="withdrawals" />);

    expect(screen.getByRole("link", { name: "KYC de clientes 1" })).toHaveAttribute(
      "href",
      "/approvals?queue=customer-kyc",
    );
    expect(screen.getByRole("link", { name: "KYC de motoristas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Veículos !" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Levantamentos 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
