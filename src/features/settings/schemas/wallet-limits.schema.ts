import { z } from "zod";

/** TOPRONTO PAY wallet types, each with its own versioned limits (UC-ADM-23). */
export const WALLET_TYPE_IDS = ["CUSTOMER", "DRIVER", "COMPANY"] as const;

export const walletTypeSchema = z.enum(WALLET_TYPE_IDS, { message: "Tipo de carteira inválido." });

/** Money fields of a limit policy. The backend names each one `<key>Aoa`, in whole kwanzas. */
export const WALLET_LIMIT_AMOUNT_KEYS = [
  "depositMin",
  "depositMax",
  "depositDailyMax",
  "balanceMax",
  "withdrawalMin",
  "withdrawalMax",
  "withdrawalDailyMax",
  "withdrawalMonthlyMax",
  "withdrawalAutoApprovalMax",
  "depositFee",
  "withdrawalFee",
] as const;

export type WalletLimitAmountKey = (typeof WALLET_LIMIT_AMOUNT_KEYS)[number];

/** Limits the payment provider imposes; ours can never go above them. */
export const PROVIDER_CAPPED_KEYS = [
  "depositMax",
  "balanceMax",
  "withdrawalMax",
  "withdrawalDailyMax",
  "withdrawalMonthlyMax",
] as const satisfies readonly WalletLimitAmountKey[];

export type ProviderCappedKey = (typeof PROVIDER_CAPPED_KEYS)[number];

/** A policy's values as the console uses them. */
export interface WalletLimitValues {
  /** Integer cents (the backend's kwanzas × 100); `null` = no limit of our own. Fees are never null. */
  amountsCents: Record<WalletLimitAmountKey, number | null>;
  freeWithdrawalsPerWeek: number | null;
}

const kwanzas = z.number();

function toCents(amount: number | null): number | null {
  return amount === null ? null : Math.round(amount * 100);
}

const apiValuesSchema = z.object({
  depositMinAoa: kwanzas.nullable(),
  depositMaxAoa: kwanzas.nullable(),
  depositDailyMaxAoa: kwanzas.nullable(),
  balanceMaxAoa: kwanzas.nullable(),
  withdrawalMinAoa: kwanzas.nullable(),
  withdrawalMaxAoa: kwanzas.nullable(),
  withdrawalDailyMaxAoa: kwanzas.nullable(),
  withdrawalMonthlyMaxAoa: kwanzas.nullable(),
  withdrawalAutoApprovalMaxAoa: kwanzas.nullable(),
  depositFeeAoa: kwanzas,
  withdrawalFeeAoa: kwanzas,
  freeWithdrawalsPerWeek: z.number().int().nullable(),
});

function toLimits(raw: z.infer<typeof apiValuesSchema>): WalletLimitValues {
  const amountsCents = {} as Record<WalletLimitAmountKey, number | null>;
  for (const key of WALLET_LIMIT_AMOUNT_KEYS) amountsCents[key] = toCents(raw[`${key}Aoa`]);
  return { amountsCents, freeWithdrawalsPerWeek: raw.freeWithdrawalsPerWeek };
}

/** One saved version (version 0 = the code defaults, never saved). */
export const walletLimitVersionSchema = apiValuesSchema
  .extend({
    walletType: walletTypeSchema,
    version: z.number().int().min(0),
    createdByAdminId: z.string().nullable(),
    createdAt: z.string().nullable(),
  })
  .transform((raw) => ({
    walletType: raw.walletType,
    version: raw.version,
    createdByAdminId: raw.createdByAdminId,
    createdAt: raw.createdAt,
    limits: toLimits(raw),
  }));

const providerSchema = z
  .object({
    depositMaxAoa: kwanzas.nullable(),
    balanceMaxAoa: kwanzas.nullable(),
    withdrawalMaxAoa: kwanzas.nullable(),
    withdrawalDailyMaxAoa: kwanzas.nullable(),
    withdrawalMonthlyMaxAoa: kwanzas.nullable(),
  })
  .transform((raw) => {
    const providerCents = {} as Record<ProviderCappedKey, number | null>;
    for (const key of PROVIDER_CAPPED_KEYS) providerCents[key] = toCents(raw[`${key}Aoa`]);
    return providerCents;
  });

/** One entry of `GET admin/payments/wallet-limits`: ours, the provider's and the stricter of both. */
export const walletLimitsOverviewSchema = z.object({
  walletType: walletTypeSchema,
  configured: walletLimitVersionSchema,
  provider: providerSchema,
  effective: apiValuesSchema.transform(toLimits),
});

export const walletLimitsOverviewListSchema = z.array(walletLimitsOverviewSchema);
export const walletLimitHistorySchema = z.array(walletLimitVersionSchema);

const withoutSpaces = (value: string) => value.replace(/\s/g, "");

/** Blank = no limit of our own (the provider's, if any, still applies). */
const optionalKwanzas = z
  .string()
  .transform(withoutSpaces)
  .pipe(z.string().regex(/^\d*$/, "Usa um número inteiro de kwanzas, sem casas decimais."))
  .transform((value) => (value === "" ? null : Number(value)));

const requiredKwanzas = z
  .string()
  .transform(withoutSpaces)
  .pipe(z.string().min(1, "Indica um valor (0 = sem taxa)."))
  .pipe(z.string().regex(/^\d+$/, "Usa um número inteiro de kwanzas, sem casas decimais."))
  .transform(Number);

const optionalCount = z
  .string()
  .transform(withoutSpaces)
  .pipe(z.string().regex(/^\d*$/, "Usa um número inteiro."))
  .transform((value) => (value === "" ? null : Number(value)));

/**
 * The form, field names = amount keys, in kwanzas. `expectedVersion` is the version on screen:
 * if someone saved meanwhile, the backend answers 409 instead of overwriting it.
 */
export const walletLimitsFormSchema = z.object({
  expectedVersion: z.string().regex(/^\d+$/, "Versão inválida.").transform(Number),
  depositMin: optionalKwanzas,
  depositMax: optionalKwanzas,
  depositDailyMax: optionalKwanzas,
  balanceMax: optionalKwanzas,
  withdrawalMin: optionalKwanzas,
  withdrawalMax: optionalKwanzas,
  withdrawalDailyMax: optionalKwanzas,
  withdrawalMonthlyMax: optionalKwanzas,
  withdrawalAutoApprovalMax: optionalKwanzas,
  depositFee: requiredKwanzas,
  withdrawalFee: requiredKwanzas,
  freeWithdrawalsPerWeek: optionalCount,
});

export type WalletLimitsForm = z.infer<typeof walletLimitsFormSchema>;
