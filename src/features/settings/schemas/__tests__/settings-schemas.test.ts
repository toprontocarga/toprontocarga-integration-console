import { describe, expect, it } from "vitest";
import { pricingCatalogSchema } from "@/features/settings/schemas/catalog.schema";
import { commissionFormSchema } from "@/features/settings/schemas/commission.schema";
import { operationalSettingsFormSchema } from "@/features/settings/schemas/operational-settings.schema";
import {
  walletLimitsFormSchema,
  walletLimitsOverviewSchema,
} from "@/features/settings/schemas/wallet-limits.schema";

const apiValues = {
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
  freeWithdrawalsPerWeek: 2,
};

const blankForm = {
  expectedVersion: "0",
  depositMin: "",
  depositMax: "",
  depositDailyMax: "",
  balanceMax: "",
  withdrawalMin: "",
  withdrawalMax: "",
  withdrawalDailyMax: "",
  withdrawalMonthlyMax: "",
  withdrawalAutoApprovalMax: "",
  depositFee: "0",
  withdrawalFee: "0",
  freeWithdrawalsPerWeek: "",
};

describe("walletLimitsOverviewSchema", () => {
  it("turns whole kwanzas into cents for ours, the provider's and the effective limits", () => {
    const overview = walletLimitsOverviewSchema.parse({
      walletType: "CUSTOMER",
      configured: {
        walletType: "CUSTOMER",
        version: 2,
        createdByAdminId: "admin-1",
        createdAt: "2026-12-20T10:00:00.000Z",
        ...apiValues,
      },
      provider: {
        depositMaxAoa: 1_000_000,
        balanceMaxAoa: null,
        withdrawalMaxAoa: null,
        withdrawalDailyMaxAoa: null,
        withdrawalMonthlyMaxAoa: null,
      },
      effective: { walletType: "CUSTOMER", version: 2, ...apiValues, depositMaxAoa: 1_000_000 },
    });

    expect(overview.configured.version).toBe(2);
    expect(overview.configured.limits.amountsCents.depositMin).toBe(50_000);
    expect(overview.configured.limits.amountsCents.depositMax).toBeNull();
    expect(overview.configured.limits.freeWithdrawalsPerWeek).toBe(2);
    expect(overview.provider.depositMax).toBe(100_000_000);
    expect(overview.effective.amountsCents.depositMax).toBe(100_000_000);
  });

  it("refuses an unknown wallet type", () => {
    const result = walletLimitsOverviewSchema.safeParse({ walletType: "BANK" });
    expect(result.success).toBe(false);
  });
});

describe("walletLimitsFormSchema", () => {
  it("reads blanks as no limit and strips spaces from amounts", () => {
    const form = walletLimitsFormSchema.parse({
      ...blankForm,
      depositMax: "500 000",
      freeWithdrawalsPerWeek: "3",
    });

    expect(form.depositMin).toBeNull();
    expect(form.depositMax).toBe(500_000);
    expect(form.depositFee).toBe(0);
    expect(form.freeWithdrawalsPerWeek).toBe(3);
    expect(form.expectedVersion).toBe(0);
  });

  it("needs both fees and refuses decimals", () => {
    const result = walletLimitsFormSchema.safeParse({
      ...blankForm,
      depositFee: "",
      depositMin: "10,5",
    });

    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["depositFee", "depositMin"]));
  });
});

describe("commissionFormSchema", () => {
  it("accepts a comma or a point", () => {
    expect(commissionFormSchema.parse({ percent: "12,5" }).percent).toBe(12.5);
    expect(commissionFormSchema.parse({ percent: " 7.25 " }).percent).toBe(7.25);
  });

  it("refuses more than 100 % or more than two decimals", () => {
    expect(commissionFormSchema.safeParse({ percent: "101" }).success).toBe(false);
    expect(commissionFormSchema.safeParse({ percent: "1,234" }).success).toBe(false);
    expect(commissionFormSchema.safeParse({ percent: "" }).success).toBe(false);
  });
});

describe("operationalSettingsFormSchema", () => {
  it("turns the changed fields into integers", () => {
    expect(operationalSettingsFormSchema.parse({ matchingMaxAttempts: " 4 " })).toEqual({
      matchingMaxAttempts: 4,
    });
  });

  it("refuses an empty form, a decimal or a strange name", () => {
    expect(operationalSettingsFormSchema.safeParse({}).success).toBe(false);
    expect(operationalSettingsFormSchema.safeParse({ matchingMaxAttempts: "4.5" }).success).toBe(
      false,
    );
    expect(operationalSettingsFormSchema.safeParse({ "a.b": "4" }).success).toBe(false);
  });
});

describe("pricingCatalogSchema", () => {
  it("turns decimal kwanza tariffs into cents", () => {
    const catalog = pricingCatalogSchema.parse({
      vehicleTypes: [
        {
          code: "carro",
          name: "Viatura ligeira",
          maxCapacityKg: 800,
          basePriceAoa: 3500.5,
          pricePerKmAoa: 450,
          maxVolumeM3: null,
          isHeavyFreight: false,
          isTruckCategory: false,
          description: null,
        },
      ],
      shipmentTypes: [],
      cargoTypes: [],
      serviceLevels: [],
    });

    expect(catalog.vehicleTypes[0]).toMatchObject({
      code: "carro",
      basePriceCents: 350_050,
      pricePerKmCents: 45_000,
    });
  });
});
