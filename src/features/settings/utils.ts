import { formatCurrency } from "@/lib/utils";
import {
  FREE_WITHDRAWALS_LABEL,
  OPERATIONAL_SETTING_GROUPS,
  OTHER_SETTINGS_GROUP,
  WALLET_LIMIT_FIELDS,
} from "./constants";
import {
  WALLET_LIMIT_AMOUNT_KEYS,
  type WalletLimitValues,
  type WalletLimitsForm,
} from "./schemas/wallet-limits.schema";
import type { OperationalSetting, OperationalSettingGroup } from "./types";

/** Groups the parameters in the order of `OPERATIONAL_SETTING_GROUPS`; empty groups are left out. */
export function groupOperationalSettings(
  settings: readonly OperationalSetting[],
): OperationalSettingGroup[] {
  const groups: OperationalSettingGroup[] = OPERATIONAL_SETTING_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    note: group.note,
    settings: [],
  }));
  const other: OperationalSettingGroup = { ...OTHER_SETTINGS_GROUP, settings: [] };

  for (const setting of settings) {
    const index = OPERATIONAL_SETTING_GROUPS.findIndex((group) =>
      setting.name.startsWith(group.prefix),
    );
    (groups[index] ?? other).settings.push(setting);
  }
  return [...groups, other].filter((group) => group.settings.length > 0);
}

/** A field still holds the value the backend sent (blanks around it do not count). */
export function isUnchangedSetting(setting: OperationalSetting, text: string): boolean {
  return text.trim() === String(setting.value);
}

/** 0.15 → 15; rounded to two decimals, the precision of the form. */
export function rateToPercent(rate: number): number {
  return Math.round(rate * 10_000) / 100;
}

/** 12.5 → 0.125, without floating point noise (12.5 / 100 is exact, 33.33 / 100 is not). */
export function percentToRate(percent: number): number {
  return Math.round(percent * 100) / 10_000;
}

/** "12,5 %" */
export function formatPercent(percent: number): string {
  return `${new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 2 }).format(percent)} %`;
}

/** Kwanzas for a form field: 1 500 000 cents → "15000"; `null` → "". */
export function centsToKwanzasText(cents: number | null): string {
  return cents === null ? "" : String(Math.round(cents / 100));
}

/** A limit for reading: an amount, or what `null` means in that place. */
export function formatLimit(cents: number | null, emptyLabel = "Sem limite"): string {
  return cents === null ? emptyLabel : formatCurrency(cents);
}

/** Body of `PUT admin/payments/wallet-limits/:walletType` (whole kwanzas, backend names). */
export function toWalletLimitsBody(form: WalletLimitsForm): Record<string, number | null> {
  const body: Record<string, number | null> = {
    expectedVersion: form.expectedVersion,
    freeWithdrawalsPerWeek: form.freeWithdrawalsPerWeek,
  };
  for (const key of WALLET_LIMIT_AMOUNT_KEYS) body[`${key}Aoa`] = form[key];
  return body;
}

/** What a version changed from the one before it, e.g. "Saldo máximo: 500 000,00 Kz → Sem limite". */
export function describeLimitChanges(newer: WalletLimitValues, older: WalletLimitValues): string[] {
  const changes = WALLET_LIMIT_FIELDS.filter(
    (field) => newer.amountsCents[field.key] !== older.amountsCents[field.key],
  ).map(
    (field) =>
      `${field.label}: ${formatLimit(older.amountsCents[field.key])} → ${formatLimit(newer.amountsCents[field.key])}`,
  );
  if (newer.freeWithdrawalsPerWeek !== older.freeWithdrawalsPerWeek) {
    const show = (count: number | null) => (count === null ? "Não se aplica" : String(count));
    changes.push(
      `${FREE_WITHDRAWALS_LABEL}: ${show(older.freeWithdrawalsPerWeek)} → ${show(newer.freeWithdrawalsPerWeek)}`,
    );
  }
  return changes;
}
