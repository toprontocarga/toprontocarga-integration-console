import { http, HttpResponse } from "msw";
import { envelope, problem } from "./envelope";

/**
 * Fake backend for the settings page: operational parameters, commission rate, wallet limits
 * (versioned, with history) and the customer API's public catalog (the service levels). It keeps state like the admin
 * fake; tests/setup.ts calls `resetSettingsBackend()` after each test. Money in whole kwanzas,
 * as the backend sends it.
 */

export const MOCK_SETTINGS_ADMIN_ID = "0f1e2d3c-0000-4000-8000-0000000000a1";

const SAVED_AT = "2026-12-20T10:00:00.000Z";

interface MockSetting {
  name: string;
  value: number;
  source: "BACKOFFICE" | "ENV" | "DEFAULT";
  description: string;
  min: number;
  max: number;
  usedIn: string;
  updatedByAdminId: string | null;
  updatedAt: string | null;
}

function setting(
  name: string,
  description: string,
  value: number,
  [min, max]: [number, number],
  usedIn: string,
  source: MockSetting["source"] = "DEFAULT",
): MockSetting {
  const saved = source === "BACKOFFICE";
  return {
    name,
    value,
    source,
    description,
    min,
    max,
    usedIn,
    updatedByAdminId: saved ? MOCK_SETTINGS_ADMIN_ID : null,
    updatedAt: saved ? SAVED_AT : null,
  };
}

type Limits = Record<string, number | null>;

type WalletTypeId = "CUSTOMER" | "DRIVER" | "COMPANY";

const WALLET_TYPES: readonly WalletTypeId[] = ["CUSTOMER", "DRIVER", "COMPANY"];

function isWalletType(value: string): value is WalletTypeId {
  return (WALLET_TYPES as readonly string[]).includes(value);
}

const INITIAL_LIMITS: Record<WalletTypeId, Limits> = {
  CUSTOMER: {
    depositMinAoa: 500,
    depositMaxAoa: 500_000,
    depositDailyMaxAoa: null,
    balanceMaxAoa: 1_000_000,
    withdrawalMinAoa: 1_000,
    withdrawalMaxAoa: 200_000,
    withdrawalDailyMaxAoa: 500_000,
    withdrawalMonthlyMaxAoa: 2_000_000,
    withdrawalAutoApprovalMaxAoa: 100_000,
    depositFeeAoa: 0,
    withdrawalFeeAoa: 100,
    freeWithdrawalsPerWeek: 2,
  },
  DRIVER: {
    depositMinAoa: null,
    depositMaxAoa: null,
    depositDailyMaxAoa: null,
    balanceMaxAoa: null,
    withdrawalMinAoa: 500,
    withdrawalMaxAoa: 500_000,
    withdrawalDailyMaxAoa: 1_000_000,
    withdrawalMonthlyMaxAoa: 5_000_000,
    withdrawalAutoApprovalMaxAoa: 200_000,
    depositFeeAoa: 0,
    withdrawalFeeAoa: 0,
    freeWithdrawalsPerWeek: null,
  },
  COMPANY: {
    depositMinAoa: 1_000,
    depositMaxAoa: 2_000_000,
    depositDailyMaxAoa: null,
    balanceMaxAoa: null,
    withdrawalMinAoa: null,
    withdrawalMaxAoa: null,
    withdrawalDailyMaxAoa: null,
    withdrawalMonthlyMaxAoa: null,
    withdrawalAutoApprovalMaxAoa: null,
    depositFeeAoa: 0,
    withdrawalFeeAoa: 0,
    freeWithdrawalsPerWeek: null,
  },
};

/** Same cap for every wallet type: enough to test "above the provider". */
export const MOCK_PROVIDER_LIMITS = {
  depositMaxAoa: 1_000_000,
  balanceMaxAoa: 2_000_000,
  withdrawalMaxAoa: null,
  withdrawalDailyMaxAoa: null,
  withdrawalMonthlyMaxAoa: 10_000_000,
};

interface PolicyVersion {
  walletType: string;
  version: number;
  limits: Limits;
  createdByAdminId: string | null;
  createdAt: string | null;
}

function createState() {
  return {
    settings: [
      setting(
        "matchingOfferTimeoutSeconds",
        "Prazo de decisão da oferta de frete (segundos)",
        60,
        [15, 600],
        "UC-MOT-07, UC-CLI-13",
      ),
      setting(
        "matchingInitialRadiusKm",
        "Raio inicial do matching (km)",
        5,
        [1, 100],
        "UC-CLI-13",
        "ENV",
      ),
      setting(
        "cancellationFeeAmount",
        "Valor da taxa de cancelamento do escalão 2",
        0,
        [0, 1_000_000],
        "UC-CLI-17, UC-EMP-38",
      ),
      setting(
        "emergencyPoliceNumber",
        "Número de emergência da Polícia Nacional / CISP",
        111,
        [100, 999_999_999],
        "UC-MOT-22 (Fluxo 1a), UC-ADM-12",
      ),
      setting(
        "driverWithdrawalMaxCount",
        "Limite máximo de desistências de frete pelo motorista no período antes de penalização automática",
        3,
        [1, 50],
        "UC-MOT-33 (Fluxo 7a), UC-ADM-12",
        "BACKOFFICE",
      ),
    ],
    commission: {
      rate: 0.15,
      updatedByAdminId: null as string | null,
      updatedAt: null as string | null,
    },
    /** Saved versions per wallet type, oldest first. CUSTOMER already has one. */
    versions: {
      CUSTOMER: [
        {
          walletType: "CUSTOMER",
          version: 1,
          limits: INITIAL_LIMITS.CUSTOMER,
          createdByAdminId: MOCK_SETTINGS_ADMIN_ID,
          createdAt: SAVED_AT,
        },
      ],
      DRIVER: [],
      COMPANY: [],
    } as Record<WalletTypeId, PolicyVersion[]>,
  };
}

let state = createState();

export function resetSettingsBackend(): void {
  state = createState();
}

function currentPolicy(walletType: WalletTypeId): PolicyVersion {
  const versions = state.versions[walletType];
  return (
    versions.at(-1) ?? {
      walletType,
      version: 0,
      limits: INITIAL_LIMITS[walletType],
      createdByAdminId: null,
      createdAt: null,
    }
  );
}

function versionDto(policy: PolicyVersion) {
  return {
    walletType: policy.walletType,
    version: policy.version,
    ...policy.limits,
    createdByAdminId: policy.createdByAdminId,
    createdAt: policy.createdAt,
  };
}

function effectiveOf(limits: Limits) {
  const effective = { ...limits };
  for (const [key, cap] of Object.entries(MOCK_PROVIDER_LIMITS)) {
    const own = limits[key] ?? null;
    effective[key] = own === null ? cap : cap === null ? own : Math.min(own, cap);
  }
  return effective;
}

const ADMIN = "*/api/v1/admin";

export const settingsBackendHandlers = [
  http.get(`${ADMIN}/settings/operational`, () =>
    envelope(state.settings, "Parâmetros operacionais obtidos com sucesso."),
  ),

  http.patch(`${ADMIN}/settings/operational`, async ({ request }) => {
    const body = (await request.json()) as Record<string, number>;
    for (const [name, value] of Object.entries(body)) {
      const current = state.settings.find((item) => item.name === name);
      if (!current) {
        return problem(422, "VALIDATION_ERROR", `Unrecognized key: "${name}"`);
      }
      if (value < current.min || value > current.max) {
        return problem(
          400,
          "OPERATIONAL_SETTING_OUT_OF_RANGE",
          `O parâmetro ${name} tem de estar entre ${current.min} e ${current.max} (recebido: ${value}).`,
        );
      }
    }
    for (const [name, value] of Object.entries(body)) {
      const current = state.settings.find((item) => item.name === name);
      if (!current) continue;
      Object.assign(current, {
        value,
        source: "BACKOFFICE",
        updatedByAdminId: MOCK_SETTINGS_ADMIN_ID,
        updatedAt: new Date().toISOString(),
      });
    }
    return envelope(state.settings, "Parâmetros operacionais atualizados com sucesso.");
  }),

  http.get(`${ADMIN}/payments/settings/commission-rate`, () =>
    envelope(
      {
        commissionRate: state.commission.rate,
        updatedByAdminId: state.commission.updatedByAdminId,
        updatedAt: state.commission.updatedAt,
      },
      "Taxa de comissão obtida com sucesso.",
    ),
  ),

  http.patch(`${ADMIN}/payments/settings/commission-rate`, async ({ request }) => {
    const { commissionRate } = (await request.json()) as { commissionRate: number };
    state.commission = {
      rate: commissionRate,
      updatedByAdminId: MOCK_SETTINGS_ADMIN_ID,
      updatedAt: new Date().toISOString(),
    };
    return envelope(
      {
        commissionRate,
        updatedByAdminId: MOCK_SETTINGS_ADMIN_ID,
        updatedAt: state.commission.updatedAt,
      },
      "Taxa de comissão atualizada com sucesso.",
    );
  }),

  http.get(`${ADMIN}/payments/wallet-limits`, () =>
    envelope(
      WALLET_TYPES.map((walletType) => {
        const policy = currentPolicy(walletType);
        return {
          walletType,
          configured: versionDto(policy),
          provider: MOCK_PROVIDER_LIMITS,
          effective: { walletType, version: policy.version, ...effectiveOf(policy.limits) },
        };
      }),
      "Limites e taxas obtidos com sucesso.",
    ),
  ),

  http.get(`${ADMIN}/payments/wallet-limits/:walletType/history`, ({ params }) => {
    const walletType = String(params.walletType);
    if (!isWalletType(walletType)) {
      return problem(422, "VALIDATION_ERROR", "Tipo de carteira inválido.");
    }
    return envelope(
      [...state.versions[walletType]].reverse().map(versionDto),
      "Histórico dos limites obtido com sucesso.",
    );
  }),

  http.put(`${ADMIN}/payments/wallet-limits/:walletType`, async ({ params, request }) => {
    const walletType = String(params.walletType);
    if (!isWalletType(walletType)) {
      return problem(422, "VALIDATION_ERROR", "Tipo de carteira inválido.");
    }
    const { expectedVersion, ...limits } = (await request.json()) as Limits & {
      expectedVersion: number;
    };
    const current = currentPolicy(walletType);
    if (current.version !== expectedVersion) {
      return problem(
        409,
        "WALLET_LIMITS_CONCURRENT_UPDATE",
        "Os limites foram alterados por outra pessoa entretanto. Atualize e tente de novo.",
      );
    }
    const above = Object.entries(MOCK_PROVIDER_LIMITS)
      .filter(([key, cap]) => {
        const own = limits[key] ?? null;
        return cap !== null && own !== null && own > cap;
      })
      .map(([key]) => key);
    if (above.length > 0) {
      return problem(
        422,
        "WALLET_LIMIT_ABOVE_PROVIDER",
        `Acima do limite do provedor: ${above.join(", ")}.`,
      );
    }
    const next: PolicyVersion = {
      walletType,
      version: current.version + 1,
      limits: { ...current.limits, ...limits },
      createdByAdminId: MOCK_SETTINGS_ADMIN_ID,
      createdAt: new Date().toISOString(),
    };
    state.versions[walletType].push(next);
    return HttpResponse.json({
      message: `Limites da carteira atualizados (versão ${next.version}).`,
      data: versionDto(next),
    });
  }),

  http.get("*/api/v1/customer/pricing/catalog", () =>
    envelope(
      {
        vehicleTypes: [
          {
            code: "moto",
            name: "Motorizada",
            maxCapacityKg: 100,
            basePriceAoa: 1500,
            pricePerKmAoa: 250,
            maxVolumeM3: null,
            isHeavyFreight: false,
            isTruckCategory: false,
            description: "Pequenas encomendas",
          },
          {
            code: "camiao",
            name: "Camião",
            maxCapacityKg: 30000,
            basePriceAoa: 25000,
            pricePerKmAoa: 2200,
            maxVolumeM3: null,
            isHeavyFreight: true,
            isTruckCategory: true,
            description: "Cargas pesadas",
          },
        ],
        shipmentTypes: [
          { code: "urbano", name: "Transporte Urbano", description: null },
          { code: "interprovincial", name: "Transporte Interprovincial", description: null },
        ],
        cargoTypes: [
          {
            code: "medio",
            name: "Médio Porte",
            maxWeightKg: 500,
            description: null,
            restrictsVehicleTypes: false,
            compatibleVehicleTypeCodes: [],
          },
          {
            code: "FTL",
            name: "Carga Completa (FTL)",
            maxWeightKg: 40000,
            description: null,
            restrictsVehicleTypes: true,
            compatibleVehicleTypeCodes: ["camiao"],
          },
        ],
        // UC-SYS-01 RN01: an urgency fee in whole kwanzas; `multiplier` is deprecated (always 1)
        serviceLevels: [
          { code: "regular", name: "Regular", multiplier: 1, urgencyFeeAoa: 0 },
          { code: "same_day", name: "Mesmo Dia", multiplier: 1, urgencyFeeAoa: 1500 },
          { code: "express", name: "Express", multiplier: 1, urgencyFeeAoa: 2500 },
          { code: "instant", name: "Instantâneo", multiplier: 1, urgencyFeeAoa: 4000 },
        ],
        deliveryOptions: [{ code: "SEND_NOW", name: "Enviar Agora" }],
      },
      "Catálogo de precificação obtido com sucesso.",
    ),
  ),
];
