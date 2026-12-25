import { describe, expect, it } from "vitest";
import { parseSettingsTab, parseWalletType } from "@/features/settings/constants";
import type { WalletLimitValues } from "@/features/settings/schemas/wallet-limits.schema";
import type { OperationalSetting } from "@/features/settings/types";
import {
  centsToKwanzasText,
  describeLimitChanges,
  formatLimit,
  formatPercent,
  groupOperationalSettings,
  isUnchangedSetting,
  percentToRate,
  rateToPercent,
  toWalletLimitsBody,
} from "@/features/settings/utils";

function setting(name: string, value = 1): OperationalSetting {
  return {
    name,
    value,
    source: "DEFAULT",
    description: name,
    min: 0,
    max: 100,
    usedIn: "UC-X",
    updatedByAdminId: null,
    updatedAt: null,
  };
}

function limits(overrides: Partial<WalletLimitValues["amountsCents"]> = {}): WalletLimitValues {
  return {
    amountsCents: {
      depositMin: 50_000,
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
      ...overrides,
    },
    freeWithdrawalsPerWeek: null,
  };
}

describe("groupOperationalSettings", () => {
  it("groups by name prefix, in the page order, and keeps unknown names in Outros", () => {
    const groups = groupOperationalSettings([
      setting("emergencyPoliceNumber"),
      setting("matchingMaxAttempts"),
      setting("driverWithdrawalMaxCount"),
      setting("brandNewSetting"),
      setting("scheduledPickupTransitWindowMinutes"),
    ]);

    expect(groups.map((group) => [group.id, group.settings.map((item) => item.name)])).toEqual([
      ["matching", ["matchingMaxAttempts"]],
      ["scheduling", ["scheduledPickupTransitWindowMinutes"]],
      ["emergency", ["emergencyPoliceNumber"]],
      ["driver-withdrawals", ["driverWithdrawalMaxCount"]],
      ["other", ["brandNewSetting"]],
    ]);
    expect(groups[3]?.note).toContain("«Limites de carteira»");
  });

  it("returns nothing for no parameters", () => {
    expect(groupOperationalSettings([])).toEqual([]);
  });
});

describe("isUnchangedSetting", () => {
  it("compares the typed text with the backend value, ignoring blanks", () => {
    expect(isUnchangedSetting(setting("a", 60), " 60 ")).toBe(true);
    expect(isUnchangedSetting(setting("a", 60), "61")).toBe(false);
    expect(isUnchangedSetting(setting("a", 60), "")).toBe(false);
  });
});

describe("commission conversions", () => {
  it("turns a rate into a percentage and back without floating point noise", () => {
    expect(rateToPercent(0.15)).toBe(15);
    expect(rateToPercent(0.125)).toBe(12.5);
    expect(percentToRate(33.33)).toBe(0.3333);
    expect(percentToRate(15)).toBe(0.15);
  });

  it("formats a percentage the Angolan way", () => {
    expect(formatPercent(12.5)).toBe("12,5 %");
    expect(formatPercent(15)).toBe("15 %");
  });
});

describe("wallet limit helpers", () => {
  it("shows cents as whole kwanzas for a form field", () => {
    expect(centsToKwanzasText(1_500_000)).toBe("15000");
    expect(centsToKwanzasText(null)).toBe("");
  });

  it("formats a limit or says what null means there", () => {
    expect(formatLimit(null)).toBe("Sem limite");
    expect(formatLimit(null, "Limite do provedor")).toBe("Limite do provedor");
    expect(formatLimit(50_000)).toMatch(/^500,00\sKz$/);
  });

  it("builds the PUT body with the backend names, in kwanzas", () => {
    const body = toWalletLimitsBody({
      expectedVersion: 3,
      depositMin: 500,
      depositMax: null,
      depositDailyMax: null,
      balanceMax: 1_000_000,
      withdrawalMin: null,
      withdrawalMax: null,
      withdrawalDailyMax: null,
      withdrawalMonthlyMax: null,
      withdrawalAutoApprovalMax: null,
      depositFee: 0,
      withdrawalFee: 100,
      freeWithdrawalsPerWeek: 2,
    });

    expect(body).toEqual({
      expectedVersion: 3,
      freeWithdrawalsPerWeek: 2,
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
    });
  });

  it("describes what a version changed", () => {
    const older = limits();
    const newer = {
      ...limits({ depositMin: 100_000, balanceMax: 50_000_000 }),
      freeWithdrawalsPerWeek: 3,
    };

    const changes = describeLimitChanges(newer, older);

    expect(changes).toHaveLength(3);
    expect(changes[0]).toMatch(/^Carregamento mínimo: 500,00\sKz → 1\s000,00\sKz$/);
    expect(changes[1]).toMatch(/^Saldo máximo: Sem limite → 500\s000,00\sKz$/);
    expect(changes[2]).toBe("Levantamentos grátis por semana: Não se aplica → 3");
    expect(describeLimitChanges(older, older)).toEqual([]);
  });
});

describe("search params", () => {
  it("falls back to the first tab and the customer wallet", () => {
    expect(parseSettingsTab("catalog")).toBe("catalog");
    expect(parseSettingsTab("nope")).toBe("operational");
    expect(parseSettingsTab(undefined)).toBe("operational");
    expect(parseWalletType("DRIVER")).toBe("DRIVER");
    expect(parseWalletType("driver")).toBe("CUSTOMER");
  });
});
