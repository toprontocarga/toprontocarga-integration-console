import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";
import type { OperationalSettingsUpdate } from "@/features/settings/actions/update-operational-settings";
import { CommissionRateForm } from "@/features/settings/components/CommissionRateForm";
import { OperationalSettingsGroupForm } from "@/features/settings/components/OperationalSettingsGroupForm";
import type { SettingsFormAction } from "@/features/settings/components/settings.types";
import { WalletLimitsForm } from "@/features/settings/components/WalletLimitsForm";
import { walletLimitsOverviewSchema } from "@/features/settings/schemas/wallet-limits.schema";
import type {
  CommissionRate,
  OperationalSettingGroup,
  WalletLimitVersion,
} from "@/features/settings/types";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function lastForm(action: ReturnType<typeof vi.fn>) {
  return Object.fromEntries((action.mock.calls.at(-1)?.[1] as FormData).entries());
}

const group: OperationalSettingGroup = {
  id: "matching",
  label: "Matching",
  settings: [
    {
      name: "matchingInitialRadiusKm",
      value: 5,
      source: "ENV",
      description: "Raio inicial do matching (km)",
      min: 1,
      max: 100,
      usedIn: "UC-CLI-13",
      updatedByAdminId: null,
      updatedAt: null,
    },
    {
      name: "matchingMaxAttempts",
      value: 3,
      source: "BACKOFFICE",
      description: "Número de tentativas do matching",
      min: 1,
      max: 20,
      usedIn: "UC-CLI-13, UC-CLI-14",
      updatedByAdminId: "admin-1",
      updatedAt: "2026-12-20T10:00:00.000Z",
    },
  ],
};

describe("OperationalSettingsGroupForm", () => {
  it("sends only the parameters that changed", async () => {
    const action = vi.fn<SettingsFormAction<OperationalSettingsUpdate>>().mockResolvedValue({
      data: { changed: ["matchingInitialRadiusKm"] },
      message: "Parâmetros operacionais atualizados com sucesso.",
    });
    render(<OperationalSettingsGroupForm group={group} action={action} />);
    const save = screen.getByRole("button", { name: "Gravar alterações" });
    expect(save).toBeDisabled();

    const radius = screen.getByLabelText("Raio inicial do matching (km)");
    await userEvent.clear(radius);
    await userEvent.type(radius, "10");
    expect(screen.getByText("1 parâmetro alterado")).toBeInTheDocument();
    await userEvent.click(save);

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Parâmetros operacionais atualizados com sucesso.",
      ),
    );
    expect(lastForm(action)).toEqual({ "setting.matchingInitialRadiusKm": "10" });
  });

  it("shows where each value comes from and when it was saved", () => {
    render(<OperationalSettingsGroupForm group={group} action={vi.fn()} />);

    const form = screen.getByRole("form", { name: "Matching" });
    expect(within(form).getByText("Do .env da API")).toBeInTheDocument();
    expect(within(form).getByText("Gravado na consola ou no backoffice")).toBeInTheDocument();
    expect(within(form).getByText(/Gravado em 20\/12\/2026/)).toBeInTheDocument();
    expect(within(form).getByText("Entre 1 e 20")).toBeInTheDocument();
  });

  it("puts the typed values back with Repor", async () => {
    render(<OperationalSettingsGroupForm group={group} action={vi.fn()} />);
    const attempts = screen.getByLabelText("Número de tentativas do matching");

    await userEvent.clear(attempts);
    await userEvent.type(attempts, "7");
    await userEvent.click(screen.getByRole("button", { name: "Repor" }));

    expect(attempts).toHaveValue(3);
    expect(screen.getByRole("button", { name: "Gravar alterações" })).toBeDisabled();
  });

  it("keeps the typed value and shows the backend refusal", async () => {
    const action = vi.fn<SettingsFormAction<OperationalSettingsUpdate>>().mockResolvedValue({
      error: { general: ["O parâmetro matchingMaxAttempts tem de estar entre 1 e 20."] },
    });
    render(<OperationalSettingsGroupForm group={group} action={action} />);
    const attempts = screen.getByLabelText("Número de tentativas do matching");

    await userEvent.clear(attempts);
    await userEvent.type(attempts, "8");
    await userEvent.click(screen.getByRole("button", { name: "Gravar alterações" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("tem de estar entre 1 e 20");
    expect(attempts).toHaveValue(8);
    expect(toast.success).not.toHaveBeenCalledWith(expect.stringContaining("matching"));
  });
});

describe("CommissionRateForm", () => {
  const commission: CommissionRate = {
    commissionRate: 0.15,
    updatedByAdminId: null,
    updatedAt: null,
  };

  it("sends the new percentage", async () => {
    const action = vi.fn<SettingsFormAction<CommissionRate>>().mockResolvedValue({
      data: { ...commission, commissionRate: 0.125 },
      message: "Taxa de comissão atualizada com sucesso.",
    });
    render(<CommissionRateForm commission={commission} action={action} />);
    const input = screen.getByLabelText("Nova comissão (%)");
    expect(input).toHaveValue("15");
    expect(screen.getByRole("button", { name: "Gravar comissão" })).toBeDisabled();

    await userEvent.clear(input);
    await userEvent.type(input, "12,5");
    await userEvent.click(screen.getByRole("button", { name: "Gravar comissão" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Taxa de comissão atualizada com sucesso."),
    );
    expect(lastForm(action)).toEqual({ percent: "12,5" });
  });

  it("shows the field error", async () => {
    const action = vi.fn<SettingsFormAction<CommissionRate>>().mockResolvedValue({
      error: { percent: ["A comissão vai de 0 a 100 %."] },
    });
    render(<CommissionRateForm commission={commission} action={action} />);

    await userEvent.clear(screen.getByLabelText("Nova comissão (%)"));
    await userEvent.type(screen.getByLabelText("Nova comissão (%)"), "120");
    await userEvent.click(screen.getByRole("button", { name: "Gravar comissão" }));

    expect(await screen.findByText("A comissão vai de 0 a 100 %.")).toBeInTheDocument();
  });
});

describe("WalletLimitsForm", () => {
  const values = {
    depositMinAoa: 500,
    depositMaxAoa: null,
    depositDailyMaxAoa: null,
    balanceMaxAoa: 1_000_000,
    withdrawalMinAoa: null,
    withdrawalMaxAoa: null,
    withdrawalDailyMaxAoa: null,
    withdrawalMonthlyMaxAoa: null,
    withdrawalAutoApprovalMaxAoa: null,
    depositFeeAoa: 0,
    withdrawalFeeAoa: 100,
    freeWithdrawalsPerWeek: null,
  };
  const overview = walletLimitsOverviewSchema.parse({
    walletType: "COMPANY",
    configured: {
      walletType: "COMPANY",
      version: 4,
      createdByAdminId: null,
      createdAt: null,
      ...values,
    },
    provider: {
      depositMaxAoa: 1_000_000,
      balanceMaxAoa: null,
      withdrawalMaxAoa: null,
      withdrawalDailyMaxAoa: null,
      withdrawalMonthlyMaxAoa: null,
    },
    effective: { walletType: "COMPANY", version: 4, ...values, depositMaxAoa: 1_000_000 },
  });

  it("shows ours, the provider's and the limit in force for each row", () => {
    render(<WalletLimitsForm overview={overview} walletLabel="Empresa" action={vi.fn()} />);

    const table = screen.getByRole("table", { name: /carteira Empresa/ });
    const depositMax = within(table).getByRole("row", { name: /Carregamento máximo/ });
    expect(within(depositMax).getByRole("textbox")).toHaveValue("");
    expect(within(depositMax).getAllByText(/1\s000\s000,00\sKz/)).toHaveLength(2);
    expect(screen.getByLabelText("Saldo máximo")).toHaveValue("1000000");
    expect(screen.getByText("Em vigor: versão 4.")).toBeInTheDocument();
  });

  it("sends every field with the version on screen", async () => {
    const action = vi.fn<SettingsFormAction<WalletLimitVersion>>().mockResolvedValue({
      data: { ...overview.configured, version: 5 },
      message: "Limites da carteira atualizados (versão 5).",
    });
    render(<WalletLimitsForm overview={overview} walletLabel="Empresa" action={action} />);

    await userEvent.type(screen.getByLabelText("Levantamento mínimo"), "2000");
    await userEvent.click(screen.getByRole("button", { name: "Gravar versão 5" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Limites da carteira atualizados (versão 5)."),
    );
    expect(lastForm(action)).toMatchObject({
      expectedVersion: "4",
      depositMin: "500",
      depositMax: "",
      withdrawalMin: "2000",
      withdrawalFee: "100",
      freeWithdrawalsPerWeek: "",
    });
  });

  it("shows field and form errors from the action", async () => {
    const action = vi.fn<SettingsFormAction<WalletLimitVersion>>().mockResolvedValue({
      error: {
        depositMin: ["Usa um número inteiro de kwanzas, sem casas decimais."],
        general: ["Acima do limite do provedor: depositMaxAoa."],
      },
    });
    render(<WalletLimitsForm overview={overview} walletLabel="Empresa" action={action} />);

    await userEvent.type(screen.getByLabelText("Carregamento máximo"), "9");
    await userEvent.click(screen.getByRole("button", { name: "Gravar versão 5" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Acima do limite do provedor");
    expect(screen.getByText("Usa um número inteiro de kwanzas, sem casas decimais.")).toBeVisible();
  });
});
