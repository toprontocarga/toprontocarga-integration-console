import { describe, expect, it } from "vitest";
import { accountChecks, accountSummary } from "@/features/users/account-checks";
import type { AccountCheck, DevUserVerification } from "@/features/users/types";
import { buildDevUser, buildDriver, buildWallet } from "@/tests/fixtures/dev-user";

function verification(overrides: Partial<DevUserVerification> = {}): DevUserVerification {
  return {
    id: "v-1",
    documentTypeCode: "BI",
    documentTypeName: "Bilhete de Identidade",
    status: "APPROVED",
    hasSelfie: true,
    requiresManualReview: false,
    manualReviewReason: null,
    rejectionReason: null,
    expirationDate: null,
    createdAt: "2026-12-24T09:30:00.000Z",
    ...overrides,
  };
}

function byId(checks: AccountCheck[], id: string): AccountCheck | undefined {
  return checks.find((check) => check.id === id);
}

const approvedCustomer = buildDevUser({
  id: "user-ana",
  identityVerifications: [verification()],
  wallet: buildWallet({ availableCents: 1_500_050 }),
});

describe("accountChecks", () => {
  it("finds nothing to do on a customer with KYC and an active wallet", () => {
    const checks = accountChecks(approvedCustomer);

    expect(checks.map((check) => [check.id, check.tone])).toEqual([
      ["phone", "ok"],
      ["kyc", "ok"],
      ["wallet", "ok"],
    ]);
    expect(byId(checks, "kyc")?.title).toBe("KYC aprovado (Bilhete de Identidade)");
    expect(byId(checks, "wallet")?.description).toMatch(/15\s?000,50/);
    expect(accountSummary(checks)).toEqual({ blocked: 0, pending: 0 });
  });

  it("blocks an unconfirmed phone and points to the code in the outbox", () => {
    const checks = accountChecks(buildDevUser({ phoneVerifiedAt: null, termsAcceptedAt: null }));

    expect(byId(checks, "phone")).toMatchObject({
      tone: "blocked",
      action: { label: "Ver o código", href: "/outbox?to=%2B244923000111" },
    });
    expect(byId(checks, "terms")?.tone).toBe("pending");
  });

  it("offers no outbox link when the account has neither phone nor email", () => {
    const checks = accountChecks(buildDevUser({ phoneVerifiedAt: null, phone: null, email: null }));

    expect(byId(checks, "phone")?.action).toBeUndefined();
  });

  it("explains a missing KYC by role", () => {
    const customer = byId(accountChecks(buildDevUser()), "kyc");
    const driver = byId(
      accountChecks(buildDevUser({ role: "DRIVER", driver: buildDriver() })),
      "kyc",
    );

    expect(customer).toMatchObject({ tone: "pending", title: "KYC não submetido" });
    expect(customer?.description).toMatch(/carteira só abre/);
    expect(driver?.description).toMatch(/documentos do motorista/);
  });

  it("sends a KYC in review to the right queue", () => {
    const customer = byId(
      accountChecks(
        buildDevUser({ identityVerifications: [verification({ status: "IN_REVIEW" })] }),
      ),
      "kyc",
    );
    const driver = byId(
      accountChecks(
        buildDevUser({
          id: "drv-1",
          role: "DRIVER",
          driver: buildDriver(),
          identityVerifications: [
            verification({
              status: "IN_REVIEW",
              requiresManualReview: true,
              manualReviewReason: "BI já usado noutra conta",
            }),
          ],
        }),
      ),
      "kyc",
    );

    expect(customer).toMatchObject({
      tone: "pending",
      title: "KYC à espera de revisão",
      description: "Documento e selfie recebidos: falta a decisão.",
      action: { href: "/approvals?queue=customer-kyc" },
    });
    expect(driver).toMatchObject({
      title: "KYC em revisão manual",
      description: "BI já usado noutra conta",
      action: { href: "/approvals?queue=driver-kyc&q=drv-1" },
    });
  });

  it("says when the selfie is missing", () => {
    const check = byId(
      accountChecks(
        buildDevUser({
          identityVerifications: [verification({ status: "IN_REVIEW", hasSelfie: false })],
        }),
      ),
      "kyc",
    );

    expect(check?.description).toBe("Documento recebido: falta a selfie da verificação facial.");
  });

  it("blocks a rejected or expired document", () => {
    const rejected = byId(
      accountChecks(
        buildDevUser({
          identityVerifications: [
            verification({ status: "REJECTED", rejectionReason: "Foto ilegível." }),
          ],
        }),
      ),
      "kyc",
    );
    const noReason = byId(
      accountChecks(
        buildDevUser({ identityVerifications: [verification({ status: "REJECTED" })] }),
      ),
      "kyc",
    );
    const expired = byId(
      accountChecks(buildDevUser({ identityVerifications: [verification({ status: "EXPIRED" })] })),
      "kyc",
    );

    expect(rejected).toMatchObject({
      tone: "blocked",
      description: "Foto ilegível. A app tem de enviar o documento de novo.",
    });
    expect(noReason?.description).toMatch(/^Sem motivo registado\./);
    expect(expired).toMatchObject({ tone: "blocked", title: "Documento de identidade expirado" });
  });

  it("shows an unknown verification status as information", () => {
    const check = byId(
      accountChecks(
        buildDevUser({ identityVerifications: [verification({ status: "NEW_STATUS" })] }),
      ),
      "kyc",
    );

    expect(check).toMatchObject({ tone: "info", title: "KYC: NEW_STATUS" });
  });

  it("lists what keeps a driver offline, each with the page that solves it", () => {
    const driver = buildDevUser({
      id: "drv-1",
      role: "DRIVER",
      identityVerifications: [verification()],
      driver: buildDriver({
        isVerified: false,
        position: null,
        isSuspended: true,
        suspensionReason: "Documentos expirados",
        suspendedUntil: null,
        vehicles: [{ ...buildDriver().vehicles[0]!, verified: false }],
      }),
    });

    const checks = accountChecks(driver);

    expect(byId(checks, "driver-approval")).toMatchObject({
      tone: "blocked",
      action: { label: "Aprovar", href: "/approvals?queue=driver-kyc&q=drv-1" },
    });
    expect(byId(checks, "suspension")).toMatchObject({
      tone: "blocked",
      title: "Motorista suspenso sem data de fim",
      description: "Documentos expirados",
    });
    expect(byId(checks, "vehicle")).toMatchObject({
      tone: "blocked",
      title: "1 veículo por verificar",
      action: { href: "/approvals?queue=vehicles" },
    });
    expect(byId(checks, "position")?.tone).toBe("pending");
    expect(byId(checks, "wallet")).toMatchObject({ tone: "pending", title: "Carteira por abrir" });
    expect(accountSummary(checks)).toEqual({ blocked: 3, pending: 2 });
  });

  it("shows a ready driver with the verified vehicle, and a suspension with an end", () => {
    const ready = accountChecks(
      buildDevUser({
        role: "DRIVER",
        identityVerifications: [verification()],
        driver: buildDriver(),
      }),
    );
    const suspended = accountChecks(
      buildDevUser({
        role: "DRIVER",
        driver: buildDriver({
          isSuspended: true,
          suspensionReason: null,
          suspendedUntil: "2026-12-31T23:00:00.000Z",
        }),
      }),
    );

    expect(byId(ready, "vehicle")).toMatchObject({
      tone: "ok",
      title: "Veículo verificado: LD-12-34-AB (Carrinha)",
    });
    expect(byId(ready, "driver-approval")?.tone).toBe("ok");
    expect(byId(suspended, "suspension")?.title).toMatch(/^Motorista suspenso até 01\/01\/2027/);
    expect(byId(suspended, "suspension")?.description).toBe("Sem motivo registado.");
  });

  it("blocks a driver with no vehicle at all", () => {
    const checks = accountChecks(
      buildDevUser({ role: "DRIVER", driver: buildDriver({ vehicles: [] }) }),
    );

    expect(byId(checks, "vehicle")).toMatchObject({
      tone: "blocked",
      title: "Sem veículo registado",
    });
    expect(byId(checks, "vehicle")?.action).toBeUndefined();
  });

  it("points wallet movements to payments and approvals", () => {
    const wallet = buildWallet({
      recentDeposits: [
        {
          id: "d1",
          reference: "900123456",
          method: "PAYMENT_REFERENCE",
          amountCents: 1_000_000,
          status: "PENDING",
          expiresAt: "2026-12-24T09:30:00.000Z",
          createdAt: "2026-12-24T09:30:00.000Z",
        },
        {
          id: "d2",
          reference: null,
          method: "PAYMENT_REFERENCE",
          amountCents: 1_000_000,
          status: "PENDING",
          expiresAt: "2026-12-24T09:30:00.000Z",
          createdAt: "2026-12-24T09:30:00.000Z",
        },
      ],
      recentWithdrawals: [
        {
          id: "w1",
          amountCents: 300_000,
          feeCents: 10_000,
          destinationMethod: "MULTICAIXA_EXPRESS",
          status: "PENDING_APPROVAL",
          failureReason: null,
          createdAt: "2026-12-24T09:30:00.000Z",
        },
        {
          id: "w2",
          amountCents: 300_000,
          feeCents: 10_000,
          destinationMethod: "MULTICAIXA_EXPRESS",
          status: "PROCESSING",
          failureReason: null,
          createdAt: "2026-12-24T09:30:00.000Z",
        },
        {
          id: "w3",
          amountCents: 300_000,
          feeCents: 10_000,
          destinationMethod: "MULTICAIXA_EXPRESS",
          status: "PROCESSING",
          failureReason: null,
          createdAt: "2026-12-24T09:30:00.000Z",
        },
      ],
    });

    const checks = accountChecks({ ...approvedCustomer, wallet });

    expect(byId(checks, "deposits")).toMatchObject({
      title: "1 carregamento à espera de pagamento",
      action: { href: "/payments?q=user-ana" },
    });
    expect(byId(checks, "withdrawals-approval")).toMatchObject({
      title: "1 levantamento à espera de aprovação",
      action: { href: "/approvals?queue=withdrawals" },
    });
    expect(byId(checks, "withdrawals-processing")).toMatchObject({
      title: "2 levantamentos em processamento",
      action: { label: "Simular transferência" },
    });
  });

  it("blocks a wallet that is not active", () => {
    const checks = accountChecks({
      ...approvedCustomer,
      wallet: buildWallet({ status: "BLOCKED" }),
    });

    expect(byId(checks, "wallet")).toMatchObject({ tone: "blocked", title: "Carteira bloqueada" });
  });

  it("follows the company of a member instead of a personal KYC or wallet", () => {
    const checks = accountChecks(
      buildDevUser({
        role: "COMPANY_MEMBER",
        companies: [
          {
            companyId: "c1",
            name: "Transportes Kianda",
            nif: "5417000000",
            permissionLevel: "OWNER",
            memberStatus: "INVITED",
            documents: [
              {
                documentTypeCode: "alvara",
                status: "PENDING",
                uploadedAt: "2026-12-24T09:30:00.000Z",
              },
              {
                documentTypeCode: "nif",
                status: "PENDING",
                uploadedAt: "2026-12-24T09:30:00.000Z",
              },
            ],
          },
        ],
      }),
    );

    expect(byId(checks, "kyc")).toBeUndefined();
    expect(byId(checks, "wallet")).toBeUndefined();
    expect(byId(checks, "company-c1-invite")?.title).toBe(
      "Convite por aceitar em Transportes Kianda",
    );
    expect(byId(checks, "company-c1-documents")).toMatchObject({
      title: "Transportes Kianda: 2 documentos por rever",
      action: { href: "/approvals?queue=companies" },
    });
  });
});
