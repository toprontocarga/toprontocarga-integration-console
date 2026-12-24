import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DriverKycQueue } from "@/features/approvals/components/DriverKycQueue";
import type { DriverKycCandidate, FlaggedDriverDocument } from "@/features/approvals/types";
import type { DevUser } from "@/features/users";

function driver(overrides: Partial<DevUser> = {}, isVerified = false): DevUser {
  return {
    id: "drv-user-1",
    firstName: "Bruno",
    lastName: "Mendes",
    email: "bruno@teste.ao",
    phone: "+244923000222",
    role: "DRIVER",
    isVerified: true,
    createdAt: "2026-12-24T09:30:00.000Z",
    identityVerifications: [
      {
        id: "v-1",
        documentTypeCode: "BI",
        documentTypeName: "Bilhete de Identidade",
        status: "APPROVED",
        hasSelfie: true,
        requiresManualReview: false,
        manualReviewReason: null,
        rejectionReason: null,
        createdAt: "2026-12-24T09:30:00.000Z",
      },
    ],
    wallet: null,
    driver: {
      id: "drv-1",
      status: "OFFLINE",
      isVerified,
      isSuspended: false,
      suspensionReason: null,
      vehicles: [],
    },
    ...overrides,
  };
}

const unique = {
  status: "ok" as const,
  value: { documentNumber: "X", isDuplicate: false, conflictingAccounts: [] },
};
const duplicate = {
  status: "ok" as const,
  value: { documentNumber: "X", isDuplicate: true, conflictingAccounts: [] },
};

const flagged: FlaggedDriverDocument = {
  id: "doc-1",
  userId: "drv-user-9",
  documentNumber: "004567890LA041",
  status: "IN_REVIEW",
  manualReviewReason: "BI já usado noutra conta",
  frontPhotoUrl: "https://files.example.test/front.jpg",
  backPhotoUrl: null,
  selfieUrl: null,
  createdAt: "2026-12-24T09:30:00.000Z",
};

function renderQueue(candidates: DriverKycCandidate[], term = "923000222") {
  return render(
    <DriverKycQueue
      flagged={{ status: "ok", items: [flagged] }}
      driverSearch={{
        search: { status: "ok", term, users: candidates.map((candidate) => candidate.user) },
        candidates,
      }}
    />,
  );
}

describe("DriverKycQueue", () => {
  it("keeps the queue and the term in the search", () => {
    renderQueue([{ user: driver(), uniqueness: unique }]);

    const search = screen.getByRole("searchbox", { name: "Telefone, email ou ID do motorista" });
    expect(search).toHaveValue("923000222");
    expect(search.closest("form")?.querySelector('input[name="queue"]')).toHaveValue("driver-kyc");
  });

  it("offers the normal approval to a driver with a unique ID card", () => {
    renderQueue([{ user: driver(), uniqueness: unique }]);

    const card = screen.getAllByRole("listitem")[0]!;
    expect(within(card).getByText("Por verificar")).toBeInTheDocument();
    expect(
      within(card).getByText(/Bilhete de Identidade: Aprovada · com selfie/),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Aprovar: KYC de Bruno Mendes" }),
    ).toHaveAttribute("type", "submit");
  });

  it("asks for a justification when the ID card is duplicated", async () => {
    renderQueue([{ user: driver(), uniqueness: duplicate }]);

    expect(screen.getByText("BI repetido noutra conta")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Aprovar: KYC de Bruno Mendes" }));
    expect(screen.getByLabelText("Justificação (BI repetido)")).toBeRequired();
  });

  it("has nothing to decide for a verified driver", () => {
    renderQueue([{ user: driver({}, true), uniqueness: unique }]);

    expect(screen.getByText("Nada a decidir: o motorista já está verificado.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Aprovar/ })).not.toBeInTheDocument();
  });

  it("links each flagged document to its driver", () => {
    renderQueue([]);

    expect(screen.getByRole("link", { name: "Abrir o motorista" })).toHaveAttribute(
      "href",
      "/approvals?queue=driver-kyc&q=drv-user-9",
    );
    expect(screen.getByText("A pesquisa não encontrou nenhum motorista.")).toBeInTheDocument();
  });
});
