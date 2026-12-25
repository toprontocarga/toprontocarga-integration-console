import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { CatalogSectionData } from "@/features/catalogs";
import { SettingsTabs } from "@/features/settings/components/SettingsTabs";
import { SettingsView } from "@/features/settings/components/SettingsView";
import { WalletLimitsHistory } from "@/features/settings/components/WalletLimitsHistory";
import { commissionRateSchema } from "@/features/settings/schemas/commission.schema";
import { operationalSettingListSchema } from "@/features/settings/schemas/operational-settings.schema";
import {
  walletLimitHistorySchema,
  walletLimitsOverviewListSchema,
} from "@/features/settings/schemas/wallet-limits.schema";
import type {
  LoadResult,
  SettingsTabData,
  SettingsTabId,
  WalletLimitVersion,
  WalletType,
} from "@/features/settings/types";

/**
 * The page's data from the MSW fake, read with the same schemas as the query. The query itself
 * (tested in node) reads server-only env vars, which jsdom refuses.
 */
async function fromBackend<T>(path: string, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  const response = await fetch(`http://backend.test/api/v1/${path}`);
  const body = (await response.json()) as { data: unknown };
  return { status: "ok", value: schema.parse(body.data) };
}

async function getSettingsTab(
  tab: SettingsTabId,
  walletType: WalletType,
): Promise<SettingsTabData> {
  switch (tab) {
    case "operational":
      return {
        tab,
        settings: await fromBackend("admin/settings/operational", operationalSettingListSchema),
      };
    case "commission":
      return {
        tab,
        commission: await fromBackend(
          "admin/payments/settings/commission-rate",
          commissionRateSchema,
        ),
      };
    case "wallet-limits":
      return {
        tab,
        walletType,
        overview: await fromBackend("admin/payments/wallet-limits", walletLimitsOverviewListSchema),
        history: await fromBackend(
          `admin/payments/wallet-limits/${walletType}/history`,
          walletLimitHistorySchema,
        ),
      };
    case "catalog":
      return { tab, catalog: vehicleTypesCatalog };
  }
}

const failed = { status: "error", message: "A API admin não respondeu em 10 s." } as const;

/** The catalogs feature reads its own routes; here only its view inside the tab matters. */
const vehicleTypesCatalog: CatalogSectionData = {
  section: "vehicle-types",
  vehicleTypes: {
    status: "ok",
    value: [
      {
        id: "vehicle-type-camiao",
        code: "camiao",
        name: "Camião",
        description: null,
        iconUrl: null,
        maxCapacityKg: 30_000,
        maxVolumeM3: null,
        isHeavyFreight: true,
        isTruckCategory: true,
        basePriceCents: 2_500_000,
        pricePerKmCents: 220_000,
        hasTariff: true,
        isActive: true,
        usage: {
          vehicleCount: 0,
          activeFreightCount: 0,
          documentRuleCount: 1,
          onlyCompatibleForCargoTypeCodes: [],
        },
      },
    ],
  },
};

function version(number: number, depositMinCents: number | null): WalletLimitVersion {
  return {
    walletType: "CUSTOMER",
    version: number,
    createdByAdminId: "0f1e2d3c-0000-4000-8000-0000000000a1",
    createdAt: "2026-12-20T10:00:00.000Z",
    limits: {
      amountsCents: {
        depositMin: depositMinCents,
        depositMax: null,
        depositDailyMax: null,
        balanceMax: null,
        withdrawalMin: null,
        withdrawalMax: null,
        withdrawalDailyMax: null,
        withdrawalMonthlyMax: null,
        withdrawalAutoApprovalMax: null,
        depositFee: 0,
        withdrawalFee: 0,
      },
      freeWithdrawalsPerWeek: null,
    },
  };
}

describe("SettingsTabs", () => {
  it("links each area and marks the active one", () => {
    render(<SettingsTabs activeTab="commission" />);

    const nav = screen.getByRole("navigation", { name: "Áreas de configuração" });
    expect(within(nav).getByRole("link", { name: "Comissão" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Catálogos" })).toHaveAttribute(
      "href",
      "/settings?tab=catalog",
    );
  });
});

describe("SettingsView", () => {
  it("groups the operational parameters into one form per group", async () => {
    render(<SettingsView data={await getSettingsTab("operational", "CUSTOMER")} />);

    expect(screen.getByRole("form", { name: "Matching" })).toBeInTheDocument();
    // The money withdrawal settings left the backend: they follow the DRIVER wallet limits
    expect(screen.queryByRole("form", { name: "Levantamentos do motorista" })).toBeNull();
    expect(screen.getByRole("form", { name: "Desistências de frete" })).toHaveTextContent(
      "Os levantamentos de dinheiro seguem os limites da carteira Motorista",
    );
    expect(screen.getByRole("form", { name: "Números de emergência" })).toBeInTheDocument();
  });

  it("shows the commission in force and where it comes from", async () => {
    render(<SettingsView data={await getSettingsTab("commission", "CUSTOMER")} />);

    expect(screen.getByText("15 %")).toBeInTheDocument();
    expect(screen.getByText("Do .env ou por omissão")).toBeInTheDocument();
    expect(
      screen.getByText("As cotações novas da app do cliente usam a comissão em vigor."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/indica sempre 15 %/)).toBeNull();
    expect(screen.getByRole("form", { name: "Comissão da plataforma" })).toBeInTheDocument();
  });

  it("shows the chosen wallet type with its history", async () => {
    render(<SettingsView data={await getSettingsTab("wallet-limits", "CUSTOMER")} />);

    expect(screen.getByRole("link", { name: "Motorista" })).toHaveAttribute(
      "href",
      "/settings?tab=wallet-limits&wallet=DRIVER",
    );
    expect(screen.getByRole("form", { name: "Limites da carteira Cliente" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gravar versão 2" })).toBeInTheDocument();
    expect(screen.getByText(/Primeira versão gravada/)).toBeInTheDocument();
  });

  it("says, on the driver wallet, that the driver app withdraws with these limits", async () => {
    render(<SettingsView data={await getSettingsTab("wallet-limits", "DRIVER")} />);

    expect(
      screen.getByText("O levantamento do motorista na app usa estes limites (UC-ADM-23)."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Em vigor: valores iniciais do código (nenhuma versão gravada)."),
    ).toBeVisible();
    expect(screen.getByText("Nenhuma versão gravada")).toBeInTheDocument();
  });

  it("shows the active catalog sub-tab with its editing forms", async () => {
    render(<SettingsView data={await getSettingsTab("catalog", "CUSTOMER")} />);

    const sections = screen.getByRole("navigation", { name: "Catálogos" });
    expect(within(sections).getByRole("link", { name: "Tipos de veículo" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const truck = screen.getByRole("article", { name: "Camião" });
    expect(truck).toHaveTextContent(/30\s000 kg/);
    expect(truck).toHaveTextContent(/25\s000,00\sKz/);
    expect(screen.getByRole("form", { name: "Novo tipo de veículo" })).toBeInTheDocument();
  });

  it("shows each failing read in place of its panel", () => {
    const { rerender } = render(<SettingsView data={{ tab: "operational", settings: failed }} />);
    expect(screen.getByText("Não foi possível carregar os parâmetros")).toBeInTheDocument();

    rerender(<SettingsView data={{ tab: "commission", commission: failed }} />);
    expect(screen.getByText("Não foi possível carregar a comissão")).toBeInTheDocument();

    rerender(
      <SettingsView
        data={{ tab: "catalog", catalog: { section: "coupons", coupons: failed, readAt: 0 } }}
      />,
    );
    expect(screen.getByText("Não foi possível carregar os cupões")).toBeInTheDocument();

    rerender(
      <SettingsView
        data={{ tab: "wallet-limits", walletType: "COMPANY", overview: failed, history: failed }}
      />,
    );
    expect(screen.getByText("Não foi possível carregar os limites")).toBeInTheDocument();
    expect(screen.getByText("Não foi possível carregar o histórico")).toBeInTheDocument();
  });

  it("says so when the backend has no limits for the wallet type", () => {
    render(
      <SettingsView
        data={{
          tab: "wallet-limits",
          walletType: "COMPANY",
          overview: { status: "ok", value: [] },
          history: { status: "ok", value: [] },
        }}
      />,
    );
    expect(
      screen.getByText("O backend não devolveu limites para a carteira Empresa."),
    ).toBeVisible();
  });
});

describe("WalletLimitsHistory", () => {
  it("describes what each version changed from the one before", () => {
    render(
      <WalletLimitsHistory
        result={{
          status: "ok",
          value: [version(3, 100_000), version(2, 50_000), version(1, null)],
        }}
      />,
    );

    const rows = screen.getAllByRole("row");
    expect(rows[1]).toHaveTextContent(/Carregamento mínimo: 500,00\sKz → 1\s000,00\sKz/);
    expect(rows[2]).toHaveTextContent(/Carregamento mínimo: Sem limite → 500,00\sKz/);
    expect(rows[3]).toHaveTextContent("Primeira versão gravada");
    expect(rows[1]).toHaveTextContent("0f1e2d3c");
  });

  it("says when older versions are out of the list or nothing changed", () => {
    render(
      <WalletLimitsHistory result={{ status: "ok", value: [version(9, 1), version(8, 1)] }} />,
    );

    const rows = screen.getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Sem alterações de valores.");
    expect(rows[2]).toHaveTextContent("Versões anteriores fora da lista.");
  });
});
