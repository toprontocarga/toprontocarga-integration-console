// @vitest-environment node
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { simulateDeposit } from "@/features/payments/actions/simulate-deposit";
import { simulatePayout } from "@/features/payments/actions/simulate-payout";
import { logger } from "@/lib/logger";
import { MOCK_DEPOSIT_REFERENCE, MOCK_IDS } from "@/tests/mocks/admin-backend";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("simulateDeposit", () => {
  it("confirms a pending top-up and refreshes the page", async () => {
    const result = await simulateDeposit(
      null,
      form({ reference: ` ${MOCK_DEPOSIT_REFERENCE} `, outcome: "CONFIRMED" }),
    );

    expect(result).toEqual({
      data: { reference: MOCK_DEPOSIT_REFERENCE, outcome: "CONFIRMED" },
      message: "Carregamento confirmado: o saldo da carteira foi creditado.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/payments");
  });

  it("turns ALREADY_PROCESSED into an error, as nothing changed", async () => {
    const result = await simulateDeposit(null, form({ reference: "900000001", outcome: "FAILED" }));

    expect(result).toEqual({
      error: { general: ["Este carregamento já tinha sido processado; nada mudou."] },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("shows the backend 404 for an unknown reference", async () => {
    const result = await simulateDeposit(null, form({ reference: "111", outcome: "CONFIRMED" }));
    expect(result).toEqual({ error: { general: ["Carregamento não encontrado."] } });
  });

  it("needs the reference and a valid outcome", async () => {
    const result = await simulateDeposit(null, form({ reference: "  ", outcome: "PAID" }));
    expect(result.error).toMatchObject({
      reference: ["Indica a referência do carregamento."],
      outcome: [expect.any(String)],
    });
  });
});

describe("simulatePayout", () => {
  it("completes a withdrawal in processing", async () => {
    const result = await simulatePayout(
      null,
      form({ withdrawalId: MOCK_IDS.processingWithdrawal, outcome: "COMPLETED" }),
    );

    expect(result.message).toBe("Transferência concluída: o levantamento terminou.");
  });

  it("turns NOT_FOUND into an error", async () => {
    const result = await simulatePayout(null, form({ withdrawalId: "nope", outcome: "COMPLETED" }));
    expect(result).toEqual({ error: { general: ["Não existe nenhum levantamento com esse ID."] } });
  });

  it("explains that only withdrawals in processing can be simulated", async () => {
    await simulatePayout(
      null,
      form({
        withdrawalId: MOCK_IDS.processingWithdrawal,
        outcome: "FAILED",
        reason: "Conta fechada",
      }),
    );
    const again = await simulatePayout(
      null,
      form({ withdrawalId: MOCK_IDS.processingWithdrawal, outcome: "COMPLETED" }),
    );

    expect(again.error?.general?.[0]).toContain("Só se simula a transferência");
  });
});
