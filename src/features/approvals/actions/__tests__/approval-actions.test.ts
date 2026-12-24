// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decideWithdrawal } from "@/features/approvals/actions/decide-withdrawal";
import { reviewCompany } from "@/features/approvals/actions/review-company";
import { reviewCustomerKyc } from "@/features/approvals/actions/review-customer-kyc";
import { reviewDriverKyc } from "@/features/approvals/actions/review-driver-kyc";
import { reviewVehicle } from "@/features/approvals/actions/review-vehicle";
import { logger } from "@/lib/logger";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { envelope } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

/** Records the JSON body of the next call to `path` and answers it with `data`. */
function captureBody(path: string, data: unknown) {
  const captured: { body?: unknown; url?: string } = {};
  server.use(
    http.post(`*/api/v1/admin/${path}`, async ({ request }) => {
      captured.url = new URL(request.url).pathname;
      const text = await request.text();
      captured.body = text ? JSON.parse(text) : undefined;
      return envelope(data);
    }),
  );
  return captured;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("reviewCustomerKyc", () => {
  it("approves, refreshes the queue and explains the effect", async () => {
    const result = await reviewCustomerKyc(MOCK_IDS.customer, null, form({ decision: "APPROVE" }));

    expect(result).toEqual({
      data: { kyc: { stage: "approved" }, wallet: { status: "ACTIVE" } },
      message: "KYC aprovado: a carteira do cliente está aberta.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/approvals");
  });

  it("sends the backend's lowercase decision and the reason", async () => {
    const captured = captureBody("customers/:id/kyc/review", {
      kyc: { stage: "rejected" },
      wallet: null,
    });

    await reviewCustomerKyc(
      MOCK_IDS.customer,
      null,
      form({ decision: "REJECT", reason: "  Selfie desfocada  " }),
    );

    expect(captured.body).toEqual({ decision: "reject", reason: "Selfie desfocada" });
  });

  it("asks for a reason of 5 characters before calling the backend", async () => {
    const result = await reviewCustomerKyc(
      MOCK_IDS.customer,
      null,
      form({ decision: "REJECT", reason: "má" }),
    );

    expect(result).toEqual({
      error: { reason: ["Indica o motivo da recusa (pelo menos 5 caracteres)."] },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses an id that could change the path", async () => {
    const result = await reviewCustomerKyc("../../companies", null, form({ decision: "APPROVE" }));
    expect(result).toEqual({ error: { general: ["Identificador inválido."] } });
  });

  it("shows the backend refusal", async () => {
    const result = await reviewCustomerKyc("someone-else", null, form({ decision: "APPROVE" }));
    expect(result).toEqual({ error: { general: ["O cliente não tem verificação em revisão."] } });
  });
});

describe("reviewVehicle", () => {
  it("sends the rejection reason the backend expects", async () => {
    const captured = captureBody("drivers/vehicles/:id/verification", {
      id: MOCK_IDS.vehicle,
      verified: false,
    });

    const result = await reviewVehicle(
      MOCK_IDS.vehicle,
      null,
      form({ decision: "REJECT", reason: "Matrícula ilegível" }),
    );

    expect(captured.body).toEqual({ decision: "REJECT", rejectionReason: "Matrícula ilegível" });
    expect(result.message).toBe("Verificação recusada: o veículo continua por verificar.");
  });

  it("approves", async () => {
    const result = await reviewVehicle(MOCK_IDS.vehicle, null, form({ decision: "APPROVE" }));
    expect(result.data).toEqual({ id: MOCK_IDS.vehicle, verified: true });
  });
});

describe("reviewCompany", () => {
  it("approves the company", async () => {
    const result = await reviewCompany(MOCK_IDS.company, null, form({ decision: "APPROVE" }));
    expect(result).toEqual({
      data: { companyId: MOCK_IDS.company, status: "APPROVED" },
      message: "Empresa aprovada: o painel da empresa fica disponível.",
    });
  });

  it("needs a reason to reject", async () => {
    const result = await reviewCompany(MOCK_IDS.company, null, form({ decision: "REJECT" }));
    expect(result).toEqual({ error: { reason: ["Indica o motivo da recusa."] } });
  });
});

describe("decideWithdrawal", () => {
  it("approves and points to the payout simulation", async () => {
    const result = await decideWithdrawal(
      MOCK_IDS.pendingWithdrawal,
      null,
      form({ decision: "APPROVE" }),
    );

    expect(result.data?.status).toBe("PROCESSING");
    expect(result.message).toContain("Simula o resultado em Pagamentos");
    expect(revalidatePath).toHaveBeenCalledWith("/approvals");
    expect(revalidatePath).toHaveBeenCalledWith("/payments");
  });

  it("says when the provider refused the transfer right away", async () => {
    server.use(
      http.post("*/api/v1/admin/payments/withdrawals/:id/approve", () =>
        envelope({
          id: MOCK_IDS.pendingWithdrawal,
          amountAoa: 1000,
          feeAoa: 0,
          totalDebitAoa: 1000,
          destination: { method: "BANK_TRANSFER", account: "AO**", holderName: "Ana" },
          status: "FAILED",
          failureReason: "IBAN inválido",
          estimatedArrivalAt: null,
          createdAt: "2026-12-24T09:30:00.000Z",
        }),
      ),
    );

    const result = await decideWithdrawal(
      MOCK_IDS.pendingWithdrawal,
      null,
      form({ decision: "APPROVE" }),
    );

    expect(result.message).toBe(
      "Levantamento aprovado, mas o fornecedor recusou a transferência: IBAN inválido",
    );
  });

  it("refuses with the reason", async () => {
    const result = await decideWithdrawal(
      MOCK_IDS.pendingWithdrawal,
      null,
      form({ decision: "REJECT", reason: "Conta de teste duplicada" }),
    );

    expect(result.data).toMatchObject({
      status: "CANCELLED",
      failureReason: "Conta de teste duplicada",
    });
  });
});

describe("reviewDriverKyc", () => {
  it("uses kyc/approve for the normal approval", async () => {
    const captured = captureBody("drivers/:id/kyc/approve", {
      userId: MOCK_IDS.driver,
      isVerified: true,
      status: "VERIFIED",
    });

    const result = await reviewDriverKyc(MOCK_IDS.driver, null, form({ decision: "APPROVE" }));

    expect(captured.url).toBe(`/api/v1/admin/drivers/${MOCK_IDS.driver}/kyc/approve`);
    expect(captured.body).toBeUndefined();
    expect(result.message).toBe("Motorista aprovado: a conta está verificada e a carteira aberta.");
  });

  it("approves a duplicate ID card through kyc/review, with the justification", async () => {
    const captured = captureBody("drivers/:id/kyc/review", {
      userId: MOCK_IDS.duplicateDriver,
      isVerified: true,
      status: "VERIFIED",
    });

    await reviewDriverKyc(
      MOCK_IDS.duplicateDriver,
      null,
      form({ decision: "APPROVE_DUPLICATE", justification: "Mesma pessoa, conta antiga apagada" }),
    );

    expect(captured.body).toEqual({
      decision: "APPROVE",
      justification: "Mesma pessoa, conta antiga apagada",
    });
  });

  it("asks for the justification of a duplicate ID card", async () => {
    const result = await reviewDriverKyc(
      MOCK_IDS.duplicateDriver,
      null,
      form({ decision: "APPROVE_DUPLICATE" }),
    );
    expect(result).toEqual({ error: { justification: ["Justifica a aprovação do BI repetido."] } });
  });

  it("rejects through kyc/review with the reason", async () => {
    const captured = captureBody("drivers/:id/kyc/review", {
      userId: MOCK_IDS.driver,
      isVerified: false,
      status: "REJECTED",
    });

    await reviewDriverKyc(
      MOCK_IDS.driver,
      null,
      form({ decision: "REJECT", reason: "BI caducado" }),
    );

    expect(captured.body).toEqual({ decision: "REJECT", rejectionReason: "BI caducado" });
  });

  it("shows what the normal approval is missing", async () => {
    const result = await reviewDriverKyc(
      MOCK_IDS.duplicateDriver,
      null,
      form({ decision: "APPROVE" }),
    );
    expect(result).toEqual({
      error: { general: ["A verificação facial ainda não foi aprovada."] },
    });
  });
});
