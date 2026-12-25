import { describe, expect, it } from "vitest";
import { parseCatalogSection, parseRequirementRole } from "@/features/catalogs/constants";
import type { CouponItem, DocumentRequirements, VehicleTypeItem } from "@/features/catalogs/types";
import {
  buildRequirementGroups,
  countText,
  couponValueText,
  decimalText,
  describeCouponConditions,
  formatCouponDiscount,
  isCouponExpired,
  isoToLuandaInput,
  wholeKwanzasText,
} from "@/features/catalogs/utils";

function vehicleType(code: string, name: string, isActive = true): VehicleTypeItem {
  return {
    id: `vehicle-type-${code}`,
    code,
    name,
    description: null,
    iconUrl: null,
    maxCapacityKg: 1000,
    maxVolumeM3: null,
    isHeavyFreight: false,
    isTruckCategory: false,
    basePriceCents: 200_000,
    pricePerKmCents: 30_000,
    hasTariff: true,
    isActive,
    usage: {
      vehicleCount: 0,
      activeFreightCount: 0,
      documentRuleCount: 0,
      onlyCompatibleForCargoTypeCodes: [],
    },
  };
}

const coupon: CouponItem = {
  id: "coupon-1",
  code: "BEMVINDO10",
  description: null,
  visibility: "PRIVATE",
  segment: "COMPANIES",
  usage: null,
  discountType: "PERCENT",
  value: 12.5,
  validFrom: "2026-12-01T00:00:00.000Z",
  validUntil: "2027-01-31T22:59:00.000Z",
  isActive: true,
  maxDiscountCents: 150_000,
  minOrderValueCents: 500_000,
  maxTotalUses: 100,
  maxUsesPerCustomer: 1,
  firstOrderOnly: true,
  companyId: "0f1e2d3c-0000-4000-8000-000000000020",
  confirmedUses: 3,
  availability: "AVAILABLE",
};

describe("parsers of the URL", () => {
  it("falls back to the vehicle types and to drivers", () => {
    expect(parseCatalogSection("coupons")).toBe("coupons");
    expect(parseCatalogSection("nope")).toBe("vehicle-types");
    expect(parseCatalogSection(undefined)).toBe("vehicle-types");
    expect(parseRequirementRole("CUSTOMER")).toBe("CUSTOMER");
    expect(parseRequirementRole("ADMIN")).toBe("DRIVER");
  });
});

describe("form values", () => {
  it("writes decimals with a comma and blanks for empty values", () => {
    expect(decimalText(1.5)).toBe("1,5");
    expect(decimalText(30000)).toBe("30000");
    expect(decimalText(null)).toBe("");
    expect(countText(4)).toBe("4");
    expect(countText(null)).toBe("");
  });

  it("writes whole kwanzas, leaving a missing tariff blank", () => {
    expect(wholeKwanzasText(150_000)).toBe("1500");
    expect(wholeKwanzasText(0)).toBe("");
    expect(wholeKwanzasText(null)).toBe("");
  });

  it("shows an ISO date in Luanda time for a datetime-local field", () => {
    expect(isoToLuandaInput("2027-01-31T22:59:00.000Z")).toBe("2027-01-31T23:59");
    expect(isoToLuandaInput("2026-12-31T23:30:00Z")).toBe("2027-01-01T00:30");
  });
});

describe("coupons", () => {
  it("describes the discount of each type", () => {
    expect(formatCouponDiscount(coupon)).toBe("12,5 %");
    expect(formatCouponDiscount({ discountType: "FIXED", value: 2000 })).toMatch(/2\s000,00\sKz/);
    expect(formatCouponDiscount({ discountType: "FREE_SHIPPING", value: 0 })).toBe("Frete grátis");
  });

  it("fills the value field only for percentages and fixed amounts", () => {
    expect(couponValueText(coupon)).toBe("12,5");
    expect(couponValueText({ discountType: "FIXED", value: 2000 })).toBe("2000");
    expect(couponValueText({ discountType: "FREE_SHIPPING", value: 0 })).toBe("");
  });

  it("is expired once the end has passed", () => {
    const end = Date.parse(coupon.validUntil);
    expect(isCouponExpired(coupon, end - 1)).toBe(false);
    expect(isCouponExpired(coupon, end + 1)).toBe(true);
  });

  it("lists its conditions in words", () => {
    const conditions = describeCouponConditions(coupon);
    expect(conditions).toHaveLength(5);
    expect(conditions[0]).toMatch(/^Desconto até 1\s500,00\sKz$/);
    expect(conditions).toContain("1 por cliente");
    expect(conditions).toContain("Só no primeiro pedido");
    expect(
      describeCouponConditions({
        ...coupon,
        maxDiscountCents: null,
        minOrderValueCents: null,
        maxUsesPerCustomer: null,
        firstOrderOnly: false,
        companyId: null,
      }),
    ).toEqual([]);
  });
});

describe("buildRequirementGroups", () => {
  const requirements: DocumentRequirements = {
    role: "DRIVER",
    groups: [
      {
        vehicleTypeCode: null,
        vehicleTypeName: null,
        vehicleTypeIsActive: null,
        documents: [
          {
            documentTypeCode: "bilhete_identidade",
            documentTypeName: "Bilhete de Identidade",
            isRequired: true,
            documentTypeIsActive: true,
          },
        ],
      },
      {
        vehicleTypeCode: "CAMIAO",
        vehicleTypeName: "Camião",
        vehicleTypeIsActive: true,
        documents: [
          {
            documentTypeCode: "livrete",
            documentTypeName: "Livrete",
            isRequired: true,
            documentTypeIsActive: true,
          },
        ],
      },
      {
        vehicleTypeCode: "barco",
        vehicleTypeName: null,
        vehicleTypeIsActive: false,
        documents: [],
      },
    ],
  };

  it("puts the general set first, then every vehicle type, then the rules left behind", () => {
    const groups = buildRequirementGroups("DRIVER", requirements, [
      vehicleType("moto", "Motorizada"),
      vehicleType("camiao", "Camião"),
      vehicleType("contentor", "Contentor", false),
    ]);

    expect(groups.map((group) => [group.vehicleTypeCode, group.title])).toEqual([
      [null, "Todos os motoristas"],
      ["moto", "Motorizada"],
      ["camiao", "Camião"],
      ["contentor", "Contentor"],
      ["barco", "barco"],
    ]);
    // The backend compares vehicle type codes without case
    expect(groups[2]?.documents.map((document) => document.documentTypeCode)).toEqual(["livrete"]);
    expect(groups[1]?.documents).toEqual([]);
    expect(groups[3]?.vehicleTypeIsActive).toBe(false);
  });

  it("shows only the KYC set for customers", () => {
    const groups = buildRequirementGroups("CUSTOMER", { role: "CUSTOMER", groups: [] }, []);
    expect(groups).toEqual([
      { vehicleTypeCode: null, title: "KYC do cliente", vehicleTypeIsActive: null, documents: [] },
    ]);
  });
});
