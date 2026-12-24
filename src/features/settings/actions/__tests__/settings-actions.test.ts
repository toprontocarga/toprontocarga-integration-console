// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateCommissionRate } from "@/features/settings/actions/update-commission-rate";
import { updateOperationalSettings } from "@/features/settings/actions/update-operational-settings";
import { updateWalletLimits } from "@/features/settings/actions/update-wallet-limits";
import { logger } from "@/lib/logger";
import { envelope } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

/** The CUSTOMER limits of the fake backend (version 1), as the form sends them. */
const customerLimitsForm = {
  expectedVersion: "1",
  depositMin: "500",
  depositMax: "500000",
  depositDailyMax: "",
  balanceMax: "1000000",
  withdrawalMin: "1000",
  withdrawalMax: "200000",
  withdrawalDailyMax: "500000",
  withdrawalMonthlyMax: "2000000",
  withdrawalAutoApprovalMax: "100000",
  depositFee: "0",
  withdrawalFee: "100",
  freeWithdrawalsPerWeek: "2",
};

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("updateOperationalSettings", () => {
  it("sends only the setting fields and refreshes the page", async () => {
    let body: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "PATCH") body = await request.clone().json();
    });

    const result = await updateOperationalSettings(
      null,
      form({ "setting.matchingInitialRadiusKm": "10", other: "ignored" }),
    );
    server.events.removeAllListeners();

    expect(result).toEqual({
      data: { changed: ["matchingInitialRadiusKm"] },
      message: "Parâmetros operacionais atualizados com sucesso.",
    });
    expect(body).toEqual({ matchingInitialRadiusKm: 10 });
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("says when nothing changed, without calling the backend", async () => {
    const result = await updateOperationalSettings(null, form({ other: "x" }));
    expect(result).toEqual({ error: { general: ["Não alteraste nenhum valor."] } });
  });

  it("shows a field error for a decimal", async () => {
    const result = await updateOperationalSettings(
      null,
      form({ "setting.matchingInitialRadiusKm": "2.5" }),
    );
    expect(result.error?.matchingInitialRadiusKm).toEqual([
      "O valor tem de ser um número inteiro.",
    ]);
  });

  it("shows the backend refusal for a value out of range", async () => {
    const result = await updateOperationalSettings(
      null,
      form({ "setting.matchingInitialRadiusKm": "500" }),
    );
    expect(result).toEqual({
      error: {
        general: [
          "O parâmetro matchingInitialRadiusKm tem de estar entre 1 e 100 (recebido: 500).",
        ],
      },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateCommissionRate", () => {
  it("sends the percentage as a rate", async () => {
    const result = await updateCommissionRate(null, form({ percent: "12,5" }));

    expect(result.message).toBe("Taxa de comissão atualizada com sucesso.");
    expect(result.data?.commissionRate).toBe(0.125);
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("needs a percentage", async () => {
    const result = await updateCommissionRate(null, form({ percent: " " }));
    expect(result.error?.percent).toEqual(["Indica a percentagem."]);
  });

  it("logs and shows a backend failure", async () => {
    server.use(
      http.patch("*/api/v1/admin/payments/settings/commission-rate", () =>
        envelope({ unexpected: true }),
      ),
    );
    vi.spyOn(logger, "error").mockImplementation(() => {});

    const result = await updateCommissionRate(null, form({ percent: "10" }));

    expect(result).toEqual({
      error: { general: ["A API admin devolveu uma resposta inesperada."] },
    });
  });
});

describe("updateWalletLimits", () => {
  it("saves a new version", async () => {
    const result = await updateWalletLimits(
      "CUSTOMER",
      null,
      form({ ...customerLimitsForm, depositMin: "1 000" }),
    );

    expect(result.message).toBe("Limites da carteira atualizados (versão 2).");
    expect(result.data?.version).toBe(2);
    expect(result.data?.limits.amountsCents.depositMin).toBe(100_000);
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("refuses to overwrite a version someone else saved", async () => {
    const result = await updateWalletLimits(
      "CUSTOMER",
      null,
      form({ ...customerLimitsForm, expectedVersion: "0" }),
    );
    expect(result.error?.general?.[0]).toMatch(/alterados por outra pessoa/);
  });

  it("shows the provider cap refusal", async () => {
    const result = await updateWalletLimits(
      "CUSTOMER",
      null,
      form({ ...customerLimitsForm, depositMax: "5000000" }),
    );
    expect(result).toEqual({
      error: { general: ["Acima do limite do provedor: depositMaxAoa."] },
    });
  });

  it("never puts an unknown wallet type in the URL", async () => {
    const result = await updateWalletLimits("../users", null, form(customerLimitsForm));
    expect(result.error?.general).toEqual(["Tipo de carteira inválido."]);
  });

  it("shows field errors before calling the backend", async () => {
    const result = await updateWalletLimits(
      "DRIVER",
      null,
      form({ ...customerLimitsForm, withdrawalFee: "" }),
    );
    expect(result.error?.withdrawalFee?.[0]).toBe("Indica um valor (0 = sem taxa).");
  });
});
