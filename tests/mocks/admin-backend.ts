import { http, HttpResponse } from "msw";
import { recordOutboxMessage } from "./dev-tools-backend";
import { envelope, problem } from "./envelope";
import { MOCK_IDS } from "./mock-ids";

/**
 * Fake admin backend for the approvals, payments and account recovery screens (F1). It keeps
 * state, so a decision removes the item from its queue as the real backend does; tests call
 * `resetAdminBackend()` (tests/setup.ts does it after each test). Shapes follow the backend:
 * amounts in whole kwanzas, wallet balances in decimal kwanzas, dates as ISO strings.
 */

export { MOCK_IDS };

export const MOCK_DEPOSIT_REFERENCE = "900123456";

const AT = "2026-12-24T09:30:00.000Z";

function verification(status: string, overrides: Record<string, unknown> = {}) {
  return {
    id: `verification-${status.toLowerCase()}`,
    documentTypeCode: "BI",
    documentTypeName: "Bilhete de Identidade",
    status,
    hasSelfie: true,
    requiresManualReview: false,
    manualReviewReason: null,
    rejectionReason: null,
    expirationDate: null,
    createdAt: AT,
    ...overrides,
  };
}

function account(id: string, firstName: string, lastName: string, phone: string, role: string) {
  return {
    id,
    firstName,
    lastName,
    email: `${firstName.toLowerCase()}@teste.ao`,
    phone,
    role,
    isVerified: true,
    phoneVerifiedAt: AT,
    termsAcceptedAt: AT,
    createdAt: AT,
    identityVerifications: [] as ReturnType<typeof verification>[],
    wallet: null as null | Record<string, unknown>,
    driver: null as null | Record<string, unknown>,
    companies: [],
  };
}

function createState() {
  const customer = account(MOCK_IDS.customer, "Ana", "Lopes", "+244923000111", "CUSTOMER");
  customer.identityVerifications = [verification("APPROVED")];
  customer.wallet = {
    id: "wallet-ana",
    // The backend sends the wallet status in lowercase
    status: "active",
    balance: 15000.5,
    heldBalance: 0,
    availableBalance: 15000.5,
    currency: "AOA",
    recentDeposits: [
      {
        id: "deposit-pending",
        reference: MOCK_DEPOSIT_REFERENCE,
        method: "MULTICAIXA_REFERENCE",
        amountAoa: 10000,
        status: "PENDING",
        expiresAt: AT,
        createdAt: AT,
      },
      {
        id: "deposit-confirmed",
        reference: "900000001",
        method: "MULTICAIXA_REFERENCE",
        amountAoa: 5000,
        status: "CONFIRMED",
        expiresAt: AT,
        createdAt: AT,
      },
    ],
    recentWithdrawals: [
      {
        id: MOCK_IDS.processingWithdrawal,
        amountAoa: 3000,
        feeAoa: 100,
        destinationMethod: "MULTICAIXA_EXPRESS",
        status: "PROCESSING",
        failureReason: null,
        createdAt: AT,
      },
    ],
  };

  const driver = account(MOCK_IDS.driver, "Bruno", "Mendes", "+244923000222", "DRIVER");
  driver.identityVerifications = [verification("APPROVED")];
  driver.driver = {
    id: "driver-bruno",
    status: "OFFLINE",
    isVerified: false,
    rating: 0,
    lastOnlineAt: null,
    position: null,
    suspendedAt: null,
    suspendedUntil: null,
    suspensionReason: null,
    isSuspended: false,
    // The vehicle waiting in the vehicles queue below
    vehicles: [
      {
        id: MOCK_IDS.vehicle,
        plate: "LD-12-34-AB",
        vehicleTypeCode: "carrinha",
        vehicleTypeName: "Carrinha",
        capacityKg: 1500,
        verified: false,
        createdAt: AT,
      },
    ],
  };

  const duplicate = account(MOCK_IDS.duplicateDriver, "Carla", "Neto", "+244923000333", "DRIVER");
  duplicate.identityVerifications = [
    verification("IN_REVIEW", {
      requiresManualReview: true,
      manualReviewReason: "BI já usado noutra conta",
    }),
  ];
  duplicate.driver = { ...driver.driver, id: "driver-carla", vehicles: [] };

  return {
    users: [customer, driver, duplicate],
    pendingCustomerKyc: [
      {
        verificationId: "verification-ana",
        userId: MOCK_IDS.customer,
        customerName: "Ana Lopes",
        documentTypeCode: "BI",
        documentNumber: "004567890LA041",
        frontPhotoUrl: "https://files.example.test/ana-front.jpg",
        backPhotoUrl: null,
        selfieUrl: "https://files.example.test/ana-selfie.jpg",
        submittedAt: AT,
      },
    ],
    pendingVehicles: [
      {
        id: MOCK_IDS.vehicle,
        driverId: "driver-bruno",
        vehicleTypeId: "vehicle-type-van",
        plate: "LD-12-34-AB",
        capacityKg: 1500,
        brand: "Toyota",
        model: "Hiace",
        color: "Branco",
        year: 2019,
        photoUrls: ["https://files.example.test/van.jpg"],
        verified: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: AT,
        updatedAt: AT,
      },
    ],
    pendingCompanies: [
      {
        company: {
          id: MOCK_IDS.company,
          nif: "5417000000",
          name: "Transportes Kianda",
          businessType: "Comércio",
          monthlyShipmentsRange: null,
          location: "Luanda",
          createdAt: AT,
        },
        members: [
          {
            id: "member-1",
            userId: "user-owner",
            jobTitle: "Gerente",
            permissionLevel: "OWNER",
            status: "ACTIVE",
            joinedAt: AT,
          },
        ],
        documents: [
          {
            id: "document-1",
            documentTypeId: "doc-type-alvara",
            fileUrl: "https://files.example.test/alvara.pdf",
            status: "PENDING",
            uploadedAt: AT,
          },
        ],
      },
    ],
    pendingWithdrawals: [
      {
        id: MOCK_IDS.pendingWithdrawal,
        amountAoa: 250000,
        feeAoa: 500,
        totalDebitAoa: 250500,
        netAoa: 250000,
        destination: {
          method: "BANK_TRANSFER",
          account: "AO** **** **** **** **** 1234",
          holderName: "Ana Lopes",
        },
        status: "PENDING_APPROVAL",
        otpExpiresAt: null,
        estimatedArrivalAt: null,
        failureReason: null,
        confirmedAt: AT,
        completedAt: null,
        createdAt: AT,
      },
    ],
    flaggedDocuments: [
      {
        id: "verification-carla",
        userId: MOCK_IDS.duplicateDriver,
        documentTypeId: "doc-type-bi",
        documentNumber: "004567890LA041",
        frontPhotoUrl: "https://files.example.test/carla-front.jpg",
        backPhotoUrl: null,
        selfieUrl: null,
        expirationDate: null,
        category: null,
        status: "IN_REVIEW",
        rejectionReason: null,
        verifiedAt: null,
        requiresManualReview: true,
        manualReviewReason: "BI já usado noutra conta",
        reviewedById: null,
        reviewedAt: null,
        reviewJustification: null,
        createdAt: AT,
        updatedAt: AT,
      },
    ],
  };
}

let state = createState();

export function resetAdminBackend(): void {
  state = createState();
}

const API = "*/api/v1/admin";

function findUser(id: string) {
  return state.users.find((user) => user.id === id);
}

/** An account of `GET admin/dev/users`, with no KYC, wallet or driver profile yet. */
export type MockUser = ReturnType<typeof account>;

export const createMockAccount = account;

export const approvedVerification = () => verification("APPROVED");

/** Adds an account another fake API created (the test personas), so the search finds it. */
export function addMockUser(user: MockUser): void {
  state.users.push(user);
}

function withdrawalsOf() {
  return state.users.flatMap((user) =>
    user.wallet ? (user.wallet.recentWithdrawals as { id: string; status: string }[]) : [],
  );
}

function depositsOf() {
  return state.users.flatMap((user) =>
    user.wallet
      ? (user.wallet.recentDeposits as { reference: string | null; status: string }[])
      : [],
  );
}

export const adminBackendHandlers = [
  // Dev tools: account search
  http.get(`${API}/dev/users`, ({ request }) => {
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    const phone = url.searchParams.get("phone");
    const email = url.searchParams.get("email");
    const users = state.users.filter(
      (user) =>
        (!userId || user.id === userId) &&
        (!phone || user.phone.endsWith(phone)) &&
        (!email || user.email.includes(email)),
    );
    return envelope(users, "Contas encontradas.");
  }),

  // Customer KYC
  http.get(`${API}/customers/kyc/pending`, () =>
    envelope(state.pendingCustomerKyc, "Verificações pendentes obtidas."),
  ),
  http.post(`${API}/customers/:userId/kyc/review`, async ({ params, request }) => {
    const index = state.pendingCustomerKyc.findIndex((item) => item.userId === params.userId);
    if (index < 0) {
      return problem(409, "KYC_NOT_AWAITING_REVIEW", "O cliente não tem verificação em revisão.");
    }
    state.pendingCustomerKyc.splice(index, 1);
    const body = (await request.json()) as { decision: string };
    const approved = body.decision === "approve";
    return envelope(
      {
        kyc: { stage: approved ? "approved" : "rejected" },
        wallet: approved ? { status: "ACTIVE" } : null,
      },
      "Verificação revista.",
    );
  }),

  // Driver KYC
  http.get(`${API}/drivers/documents/manual-review`, () =>
    envelope(state.flaggedDocuments, "Documentos para revisão manual."),
  ),
  http.get(`${API}/drivers/:driverUserId/kyc/uniqueness`, ({ params }) => {
    const isDuplicate = params.driverUserId === MOCK_IDS.duplicateDriver;
    return envelope({
      documentNumber: "004567890LA041",
      isDuplicate,
      conflictingAccounts: isDuplicate
        ? [
            {
              verificationId: "v-1",
              userId: MOCK_IDS.customer,
              status: "APPROVED",
              createdAt: AT,
              accountDeleted: false,
            },
          ]
        : [],
      requiresManualReview: isDuplicate,
      manualReviewReason: isDuplicate ? "BI já usado noutra conta" : null,
    });
  }),
  http.post(`${API}/drivers/:driverUserId/kyc/approve`, ({ params }) => {
    const user = findUser(String(params.driverUserId));
    if (!user?.driver) return problem(404, "USER_NOT_FOUND", "Utilizador não encontrado.");
    if (user.identityVerifications[0]?.status !== "APPROVED") {
      return problem(
        400,
        "KYC_REQUIREMENTS_NOT_MET",
        "A verificação facial ainda não foi aprovada.",
      );
    }
    user.driver.isVerified = true;
    return envelope(
      { driverId: user.driver.id, userId: user.id, isVerified: true, status: "VERIFIED" },
      "KYC aprovado.",
    );
  }),
  http.post(`${API}/drivers/:driverUserId/kyc/review`, async ({ params, request }) => {
    const user = findUser(String(params.driverUserId));
    if (!user?.driver) return problem(404, "USER_NOT_FOUND", "Utilizador não encontrado.");
    const body = (await request.json()) as { decision: string };
    const approved = body.decision === "APPROVE";
    user.driver.isVerified = approved;
    return envelope(
      {
        driverId: user.driver.id,
        userId: user.id,
        isVerified: approved,
        status: approved ? "VERIFIED" : "REJECTED",
      },
      "KYC revisto.",
    );
  }),

  // Vehicles
  http.get(`${API}/drivers/vehicles/pending-verification`, () =>
    envelope(state.pendingVehicles, "Veículos por verificar obtidos com sucesso."),
  ),
  http.post(`${API}/drivers/vehicles/:id/verification`, async ({ params, request }) => {
    const vehicle = state.pendingVehicles.find((item) => item.id === params.id);
    if (!vehicle) return problem(404, "VEHICLE_NOT_FOUND", "Veículo não encontrado.");
    const body = (await request.json()) as { decision: string };
    if (body.decision === "APPROVE") {
      state.pendingVehicles = state.pendingVehicles.filter((item) => item.id !== params.id);
      // The account search shows the same vehicle as verified from now on
      for (const user of state.users) {
        const vehicles = (user.driver?.vehicles ?? []) as { id: string; verified: boolean }[];
        for (const item of vehicles) if (item.id === params.id) item.verified = true;
      }
    }
    return envelope({ ...vehicle, verified: body.decision === "APPROVE" }, "Veículo revisto.");
  }),

  // Companies
  http.get(`${API}/companies/pending`, () =>
    envelope(state.pendingCompanies, "Empresas pendentes obtidas."),
  ),
  http.post(`${API}/companies/:id/review`, async ({ params, request }) => {
    const item = state.pendingCompanies.find((entry) => entry.company.id === params.id);
    if (!item) return problem(404, "COMPANY_NOT_FOUND", "Empresa não encontrada.");
    state.pendingCompanies = state.pendingCompanies.filter((entry) => entry !== item);
    const body = (await request.json()) as { decision: "APPROVE" | "REJECT" };
    const status = body.decision === "APPROVE" ? "APPROVED" : "REJECTED";
    return envelope(
      {
        companyId: item.company.id,
        companyName: item.company.name,
        nif: item.company.nif,
        status,
        dashboardState: status,
        decision: body.decision,
        message: "Empresa revista.",
      },
      "Empresa revista.",
    );
  }),

  // Withdrawals
  http.get(`${API}/payments/withdrawals/pending`, () =>
    envelope(state.pendingWithdrawals, "Levantamentos pendentes obtidos com sucesso."),
  ),
  http.post(`${API}/payments/withdrawals/:id/approve`, ({ params }) => {
    const withdrawal = state.pendingWithdrawals.find((item) => item.id === params.id);
    if (!withdrawal) {
      return problem(404, "WALLET_WITHDRAWAL_NOT_FOUND", "Levantamento não encontrado.");
    }
    state.pendingWithdrawals = state.pendingWithdrawals.filter((item) => item !== withdrawal);
    return envelope(
      { ...withdrawal, status: "PROCESSING", estimatedArrivalAt: AT },
      "Levantamento aprovado.",
    );
  }),
  http.post(`${API}/payments/withdrawals/:id/reject`, async ({ params, request }) => {
    const withdrawal = state.pendingWithdrawals.find((item) => item.id === params.id);
    if (!withdrawal) {
      return problem(404, "WALLET_WITHDRAWAL_NOT_FOUND", "Levantamento não encontrado.");
    }
    state.pendingWithdrawals = state.pendingWithdrawals.filter((item) => item !== withdrawal);
    const body = (await request.json()) as { reason: string };
    return envelope(
      { ...withdrawal, status: "CANCELLED", failureReason: body.reason },
      "Levantamento recusado.",
    );
  }),

  // Payment simulations
  http.post(`${API}/payments/deposits/simulate`, async ({ request }) => {
    const body = (await request.json()) as { reference: string; outcome: string };
    const deposit = depositsOf().find((item) => item.reference === body.reference);
    if (!deposit) return problem(404, "WALLET_DEPOSIT_NOT_FOUND", "Carregamento não encontrado.");
    if (deposit.status !== "PENDING") {
      return envelope({ reference: body.reference, outcome: "ALREADY_PROCESSED" }, "Simulado.");
    }
    deposit.status = body.outcome;
    return envelope({ reference: body.reference, outcome: body.outcome }, "Pagamento simulado.");
  }),
  http.post(`${API}/payments/withdrawals/simulate`, async ({ request }) => {
    const body = (await request.json()) as { withdrawalId: string; outcome: string };
    const withdrawal = withdrawalsOf().find((item) => item.id === body.withdrawalId);
    if (!withdrawal) {
      return envelope({ withdrawalId: body.withdrawalId, outcome: "NOT_FOUND" }, "Simulado.");
    }
    if (withdrawal.status !== "PROCESSING") {
      return envelope(
        { withdrawalId: body.withdrawalId, outcome: "ALREADY_PROCESSED" },
        "Simulado.",
      );
    }
    withdrawal.status = body.outcome;
    return envelope(
      { withdrawalId: body.withdrawalId, outcome: body.outcome },
      "Transferência simulada.",
    );
  }),

  // Account recovery (HTTP 201)
  http.post(`${API}/customers/:customerId/account-recovery`, async ({ params, request }) => {
    const user = findUser(String(params.customerId));
    if (!user) {
      return problem(404, "ACCOUNT_RECOVERY_CUSTOMER_NOT_FOUND", "Cliente não encontrado.");
    }
    const body = (await request.json()) as { newPhone: string };
    const digits = body.newPhone.replace(/\D/g, "").slice(-9);
    const newPhone = `+244${digits}`;
    if (newPhone === user.phone) {
      return problem(400, "SAME_PHONE_NUMBER", "O número novo é igual ao atual.");
    }
    // The real backend sends the code by SMS to the new number: it lands in the outbox
    const code = String(100_000 + Math.floor(Math.random() * 900_000));
    recordOutboxMessage({
      channel: "SMS",
      to: newPhone,
      subject: null,
      content: `ToPronto: o código para recuperar a sua conta é ${code}.`,
      code,
    });
    return HttpResponse.json(
      {
        message: "Código de recuperação enviado.",
        data: {
          recoveryId: "recovery-1",
          customerId: user.id,
          newPhone,
          expiresAt: "2026-12-24T09:45:00.000Z",
          kycMatched: true,
        },
      },
      { status: 201 },
    );
  }),
];
