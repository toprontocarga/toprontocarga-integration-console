import type { BadgeVariant } from "@/components/ui/Badge";
import type { ProviderCappedKey, WalletLimitAmountKey } from "./schemas/wallet-limits.schema";
import type { SettingSource, SettingsTabId, WalletType } from "./types";

/** Tabs of the settings page. The catalogs are read-only until the backend has admin routes. */
export const SETTINGS_TABS = [
  { id: "operational", label: "Parâmetros operacionais" },
  { id: "commission", label: "Comissão" },
  { id: "wallet-limits", label: "Limites de carteira" },
  { id: "catalog", label: "Catálogos" },
] as const;

export const DEFAULT_SETTINGS_TAB: SettingsTabId = "operational";

export function parseSettingsTab(value: string | undefined): SettingsTabId {
  return SETTINGS_TABS.find((tab) => tab.id === value)?.id ?? DEFAULT_SETTINGS_TAB;
}

export const SETTING_SOURCES: Readonly<
  Record<SettingSource, { label: string; variant: BadgeVariant }>
> = {
  BACKOFFICE: { label: "Gravado na consola ou no backoffice", variant: "primary" },
  ENV: { label: "Do .env da API", variant: "info" },
  DEFAULT: { label: "Valor por omissão", variant: "default" },
};

/**
 * Operational parameters grouped by the start of their name, in the order the apps meet them.
 * A name no group matches lands in "Outros", so a new backend parameter still shows up.
 */
export const OPERATIONAL_SETTING_GROUPS: readonly {
  id: string;
  prefix: string;
  label: string;
  note?: string;
}[] = [
  { id: "matching", prefix: "matching", label: "Matching" },
  { id: "scheduling", prefix: "scheduled", label: "Pedidos agendados" },
  { id: "pickup", prefix: "pickup", label: "Deslocação para a recolha" },
  { id: "cancellation", prefix: "cancellation", label: "Cancelamento" },
  { id: "payments", prefix: "payment", label: "Captura de pagamentos" },
  { id: "kyc", prefix: "kyc", label: "KYC facial" },
  { id: "proofs", prefix: "proof", label: "Provas de chegada, recolha e entrega" },
  { id: "documents", prefix: "document", label: "Documentos do motorista" },
  { id: "delivery", prefix: "delivery", label: "Entrega" },
  { id: "ratings", prefix: "rating", label: "Avaliações" },
  {
    id: "withdrawals",
    prefix: "withdrawal",
    label: "Levantamentos do motorista",
    note: "A app do motorista calcula o levantamento com estes valores (UC-MOT-18), não com os limites da carteira DRIVER.",
  },
  { id: "emergency", prefix: "emergency", label: "Números de emergência" },
  { id: "driver-withdrawals", prefix: "driverWithdrawal", label: "Desistências de frete" },
];

export const OTHER_SETTINGS_GROUP = { id: "other", label: "Outros" } as const;

export const WALLET_TYPES: readonly { id: WalletType; label: string }[] = [
  { id: "CUSTOMER", label: "Cliente" },
  { id: "DRIVER", label: "Motorista" },
  { id: "COMPANY", label: "Empresa" },
];

export const DEFAULT_WALLET_TYPE: WalletType = "CUSTOMER";

export function parseWalletType(value: string | undefined): WalletType {
  return WALLET_TYPES.find((type) => type.id === value)?.id ?? DEFAULT_WALLET_TYPE;
}

/** Rows of the wallet limits form, in the order of a deposit then a withdrawal. */
export const WALLET_LIMIT_FIELDS: readonly {
  key: WalletLimitAmountKey;
  label: string;
  /** Fees are mandatory (0 = no fee); every other blank field means "no limit of our own". */
  required?: boolean;
  providerCapped?: ProviderCappedKey;
}[] = [
  { key: "depositMin", label: "Carregamento mínimo" },
  { key: "depositMax", label: "Carregamento máximo", providerCapped: "depositMax" },
  { key: "depositDailyMax", label: "Total carregado por dia" },
  { key: "balanceMax", label: "Saldo máximo", providerCapped: "balanceMax" },
  { key: "withdrawalMin", label: "Levantamento mínimo" },
  { key: "withdrawalMax", label: "Levantamento máximo", providerCapped: "withdrawalMax" },
  {
    key: "withdrawalDailyMax",
    label: "Total levantado por dia",
    providerCapped: "withdrawalDailyMax",
  },
  {
    key: "withdrawalMonthlyMax",
    label: "Total levantado por mês",
    providerCapped: "withdrawalMonthlyMax",
  },
  { key: "withdrawalAutoApprovalMax", label: "Aprovação automática até" },
  { key: "depositFee", label: "Taxa por carregamento", required: true },
  { key: "withdrawalFee", label: "Taxa por levantamento", required: true },
];

export const FREE_WITHDRAWALS_LABEL = "Levantamentos grátis por semana";
