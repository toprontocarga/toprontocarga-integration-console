// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { releaseAccountRecovery } from "@/features/account-recovery/actions/release-account-recovery";
import { logger } from "@/lib/logger";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const valid = {
  newPhone: "923 999 888",
  identityDocumentNumber: "004567890LA041",
  verificationNote: "Perguntas de segurança e foto do BI.",
};

beforeEach(() => {
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("releaseAccountRecovery", () => {
  it("releases the code (HTTP 201) and names the new number", async () => {
    const result = await releaseAccountRecovery(MOCK_IDS.customer, null, form(valid));

    expect(result).toEqual({
      data: {
        recoveryId: "recovery-1",
        customerId: MOCK_IDS.customer,
        newPhone: "+244923999888",
        expiresAt: "2026-12-24T09:45:00.000Z",
        kycMatched: true,
      },
      message: "Recuperação iniciada: código enviado por SMS para +244923999888.",
    });
  });

  it("checks the fields with the backend's rules", async () => {
    const result = await releaseAccountRecovery(
      MOCK_IDS.customer,
      null,
      form({ newPhone: "923", identityDocumentNumber: "12", verificationNote: "curta" }),
    );

    expect(result.error).toEqual({
      newPhone: ["Indica o número novo do cliente (pelo menos 9 dígitos)."],
      identityDocumentNumber: ["Número do documento inválido."],
      verificationNote: ["Descreve como a identidade foi confirmada (pelo menos 10 caracteres)."],
    });
  });

  it("shows the backend refusal", async () => {
    const result = await releaseAccountRecovery(
      MOCK_IDS.customer,
      null,
      form({ ...valid, newPhone: "+244923000111" }),
    );
    expect(result).toEqual({ error: { general: ["O número novo é igual ao atual."] } });
  });
});
