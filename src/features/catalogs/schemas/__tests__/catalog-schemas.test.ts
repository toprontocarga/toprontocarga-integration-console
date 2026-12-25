import { describe, expect, it } from "vitest";
import { createCargoTypeFormSchema } from "@/features/catalogs/schemas/cargo-type.schema";
import {
  adminCouponListSchema,
  createCouponFormSchema,
  parseCouponValue,
  updateCouponFormSchema,
} from "@/features/catalogs/schemas/coupon.schema";
import { documentRequirementsFormSchema } from "@/features/catalogs/schemas/document-requirements.schema";
import { createDocumentTypeFormSchema } from "@/features/catalogs/schemas/document-type.schema";
import { formFields, luandaDateTimeField } from "@/features/catalogs/schemas/form-fields";
import { serviceLevelsSchema } from "@/features/catalogs/schemas/service-level.schema";
import { createShipmentTypeFormSchema } from "@/features/catalogs/schemas/shipment-type.schema";
import {
  adminVehicleTypeListSchema,
  createVehicleTypeFormSchema,
  updateVehicleTypeFormSchema,
  vehicleTariffFormSchema,
} from "@/features/catalogs/schemas/vehicle-type.schema";

function messages(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]),
  );
}

const vehicleForm = {
  code: " carrinha_media ",
  name: "Carrinha média",
  description: "",
  iconUrl: "",
  maxCapacityKg: "1500,5",
  maxVolumeM3: "",
  isHeavyFreight: "on",
  isTruckCategory: undefined,
};

describe("vehicle type forms", () => {
  it("turns the form into the backend body", () => {
    expect(createVehicleTypeFormSchema.parse(vehicleForm)).toEqual({
      code: "carrinha_media",
      name: "Carrinha média",
      description: null,
      iconUrl: null,
      maxCapacityKg: 1500.5,
      maxVolumeM3: null,
      isHeavyFreight: true,
      isTruckCategory: false,
    });
  });

  it("refuses what the backend refuses", () => {
    const result = createVehicleTypeFormSchema.safeParse({
      ...vehicleForm,
      code: "Carrinha",
      name: "C",
      iconUrl: "http://cdn.topronto.ao/x.png",
      maxCapacityKg: "200000",
      maxVolumeM3: "0",
    });

    expect(messages(result)).toEqual({
      code: "O código usa só letras minúsculas, algarismos e _ (2 a 40 caracteres).",
      name: "O nome deve ter pelo menos 2 caracteres.",
      iconUrl: "Usa um endereço https, p. ex. https://cdn.topronto.ao/icone.png.",
      maxCapacityKg: "Vai até 100 000 kg.",
      maxVolumeM3: "Tem de ser maior que zero.",
    });
  });

  it("asks for the capacity and accepts only digits in it", () => {
    expect(
      messages(updateVehicleTypeFormSchema.safeParse({ ...vehicleForm, maxCapacityKg: "" })),
    ).toMatchObject({ maxCapacityKg: "Indica a capacidade máxima." });
    expect(
      messages(updateVehicleTypeFormSchema.safeParse({ ...vehicleForm, maxCapacityKg: "1 500" })),
    ).toMatchObject({ maxCapacityKg: "Usa só algarismos, com vírgula para as décimas." });
  });

  it("takes the tariff in whole kwanzas", () => {
    expect(vehicleTariffFormSchema.parse({ basePriceAoa: "1500", pricePerKmAoa: " 250 " })).toEqual(
      {
        basePriceAoa: 1500,
        pricePerKmAoa: 250,
      },
    );
    expect(
      messages(vehicleTariffFormSchema.safeParse({ basePriceAoa: "1500,5", pricePerKmAoa: "0" })),
    ).toEqual({
      basePriceAoa: "Usa um número inteiro, sem casas decimais.",
      pricePerKmAoa: "Tem de ser pelo menos 1.",
    });
  });

  it("reads the list in cents, with the usage", () => {
    const [moto] = adminVehicleTypeListSchema.parse([
      {
        id: "v1",
        code: "moto",
        name: "Motorizada",
        description: null,
        iconUrl: null,
        maxCapacityKg: 100,
        maxVolumeM3: null,
        isHeavyFreight: false,
        isTruckCategory: false,
        basePriceAoa: 1500.5,
        pricePerKmAoa: 250,
        hasTariff: true,
        isActive: true,
        usage: {
          vehicleCount: 4,
          activeFreightCount: 1,
          documentRuleCount: 0,
          onlyCompatibleForCargoTypeCodes: [],
        },
      },
    ]);
    expect(moto).toMatchObject({ basePriceCents: 150_050, pricePerKmCents: 25_000 });
    expect(moto).not.toHaveProperty("basePriceAoa");
  });
});

describe("cargo, shipment and document type forms", () => {
  it("accepts capitals only in cargo codes", () => {
    expect(
      createCargoTypeFormSchema.parse({
        code: "LTL",
        name: "Carga fracionada",
        description: " ",
        maxWeightKg: "40000",
      }),
    ).toEqual({ code: "LTL", name: "Carga fracionada", description: null, maxWeightKg: 40000 });
    expect(
      createShipmentTypeFormSchema.safeParse({ code: "LTL", name: "Envio", description: "" })
        .success,
    ).toBe(false);
  });

  it("reads the document type boxes", () => {
    expect(
      createDocumentTypeFormSchema.parse({
        code: "licenca",
        name: "Licença",
        description: "Alvará",
        requiresBackPhoto: "on",
        requiresExpirationDate: undefined,
        requiresCategory: "true",
      }),
    ).toMatchObject({
      requiresBackPhoto: true,
      requiresExpirationDate: false,
      requiresCategory: true,
    });
  });

  it("refuses a description above 200 characters", () => {
    const result = createShipmentTypeFormSchema.safeParse({
      code: "rapido",
      name: "Rápido",
      description: "x".repeat(201),
    });
    expect(messages(result)).toEqual({
      description: "A descrição deve ter no máximo 200 caracteres.",
    });
  });
});

describe("document requirements form", () => {
  it("sends null for the general set", () => {
    expect(
      documentRequirementsFormSchema.parse({
        role: "DRIVER",
        vehicleTypeCode: "",
        documents: [{ documentTypeCode: "livrete", isRequired: false }],
      }),
    ).toEqual({
      role: "DRIVER",
      vehicleTypeCode: null,
      documents: [{ documentTypeCode: "livrete", isRequired: false }],
    });
  });

  it("refuses an empty customer KYC and a vehicle type for customers", () => {
    const result = documentRequirementsFormSchema.safeParse({
      role: "CUSTOMER",
      vehicleTypeCode: "camiao",
      documents: [],
    });
    expect(messages(result)).toEqual({
      vehicleTypeCode: "O KYC do cliente não depende do tipo de veículo.",
      documents: "O KYC do cliente precisa de pelo menos um documento.",
    });
  });

  it("refuses an invalid vehicle type code", () => {
    expect(
      documentRequirementsFormSchema.safeParse({
        role: "DRIVER",
        vehicleTypeCode: "Camião",
        documents: [],
      }).success,
    ).toBe(false);
  });
});

const couponForm = {
  code: " bemvindo10 ",
  description: " 10 % no primeiro frete ",
  visibility: "on",
  segment: "INDIVIDUALS",
  discountType: "PERCENT",
  value: "12,5",
  validFrom: "",
  validUntil: "2027-01-31T23:59",
  maxDiscountAoa: "1500",
  minOrderValueAoa: "",
  maxTotalUses: "100",
  maxUsesPerCustomer: "1",
  companyId: "",
  firstOrderOnly: "on",
};

describe("coupon forms", () => {
  it("turns the form into the backend body, in capitals and Luanda time", () => {
    expect(createCouponFormSchema.parse(couponForm)).toEqual({
      code: "BEMVINDO10",
      description: "10 % no primeiro frete",
      visibility: "PUBLIC",
      segment: "INDIVIDUALS",
      discountType: "PERCENT",
      value: 12.5,
      validFrom: undefined,
      validUntil: "2027-01-31T23:59:00+01:00",
      maxDiscountAoa: 1500,
      minOrderValueAoa: null,
      maxTotalUses: 100,
      maxUsesPerCustomer: 1,
      companyId: null,
      firstOrderOnly: true,
    });
  });

  it("sends no value for free shipping", () => {
    const body = createCouponFormSchema.parse({
      ...couponForm,
      discountType: "FREE_SHIPPING",
      value: "",
    });
    expect(body).not.toHaveProperty("value");
  });

  it("keeps a coupon private unless the box is ticked, and clears a blank description", () => {
    expect(
      createCouponFormSchema.parse({ ...couponForm, visibility: undefined, description: "  " }),
    ).toMatchObject({ visibility: "PRIVATE", description: null });
  });

  it("puts the coupon of one company in the companies segment", () => {
    const companyId = "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f";
    expect(messages(createCouponFormSchema.safeParse({ ...couponForm, companyId }))).toEqual({
      segment: "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).",
    });
    expect(
      createCouponFormSchema.parse({ ...couponForm, companyId, segment: "COMPANIES" }),
    ).toMatchObject({ companyId, segment: "COMPANIES" });
    expect(messages(createCouponFormSchema.safeParse({ ...couponForm, segment: "VIP" }))).toEqual({
      segment: expect.any(String),
    });
  });

  it("checks the terms against each other", () => {
    const result = updateCouponFormSchema.safeParse({
      ...couponForm,
      value: "150",
      validFrom: "2027-02-01T00:00",
      maxTotalUses: "1",
      maxUsesPerCustomer: "2",
      companyId: "acme",
    });
    expect(messages(result)).toEqual({
      value: "A percentagem tem de ser maior que 0 e no máximo 100.",
      validUntil: "A data de fim tem de ser posterior à data de início.",
      maxUsesPerCustomer: "O limite por cliente não pode ser maior que o limite total.",
      companyId: "Usa o id (UUID) de uma empresa.",
    });
  });

  it("asks for the start when editing", () => {
    expect(messages(updateCouponFormSchema.safeParse(couponForm))).toEqual({
      validFrom: "Indica a data e a hora.",
    });
  });

  it("explains each wrong value by type", () => {
    expect(parseCouponValue("PERCENT", "")).toEqual({ error: "Indica o valor do desconto." });
    expect(parseCouponValue("PERCENT", "12,555")).toEqual({
      error: "Usa uma percentagem com até duas casas decimais.",
    });
    expect(parseCouponValue("FIXED", "2000")).toEqual({ value: 2000 });
    expect(parseCouponValue("FIXED", "20,5")).toEqual({
      error: "O desconto fixo é um valor inteiro em kwanzas.",
    });
    expect(parseCouponValue("FIXED", "0")).toEqual({
      error: "O desconto fixo tem de ser maior que 0.",
    });
    expect(parseCouponValue("FIXED", "20000000")).toEqual({
      error: "O desconto vai até 10 000 000 Kz.",
    });
    expect(parseCouponValue("FREE_SHIPPING", "5")).toEqual({});
  });

  it("reads the visibility, the segment and the uses split by segment, in cents", () => {
    const [coupon] = adminCouponListSchema.parse([
      {
        id: "c1",
        code: "EMPRESAS5",
        description: "5 % para empresas",
        visibility: "PUBLIC",
        segment: "COMPANIES",
        discountType: "PERCENT",
        value: 5,
        validFrom: "2026-12-01T00:00:00.000Z",
        validUntil: "2027-01-01T00:00:00.000Z",
        isActive: true,
        maxDiscountAoa: null,
        minOrderValueAoa: null,
        maxTotalUses: null,
        maxUsesPerCustomer: null,
        firstOrderOnly: false,
        companyId: null,
        confirmedUses: 3,
        usage: {
          individuals: { confirmedUses: 1, costAoa: 250.5 },
          companies: { confirmedUses: 2, costAoa: 1000 },
          totalCostAoa: 1250.5,
        },
        availability: "AVAILABLE",
      },
    ]);
    expect(coupon).toMatchObject({
      description: "5 % para empresas",
      visibility: "PUBLIC",
      segment: "COMPANIES",
      usage: {
        individuals: { confirmedUses: 1, costCents: 25_050 },
        companies: { confirmedUses: 2, costCents: 100_000 },
        totalCostCents: 125_050,
      },
    });
  });

  it("reads the list with money in cents", () => {
    const [coupon] = adminCouponListSchema.parse([
      {
        id: "c1",
        code: "BEMVINDO10",
        discountType: "FIXED",
        value: 500,
        validFrom: "2026-12-01T00:00:00.000Z",
        validUntil: "2027-01-01T00:00:00.000Z",
        isActive: true,
        maxDiscountAoa: null,
        minOrderValueAoa: 5000,
        maxTotalUses: null,
        maxUsesPerCustomer: null,
        firstOrderOnly: false,
        companyId: null,
        confirmedUses: 2,
        availability: "AVAILABLE",
      },
    ]);
    expect(coupon).toMatchObject({ maxDiscountCents: null, minOrderValueCents: 500_000 });
  });

  it("reads an older backend with the values its migration gives", () => {
    const base = {
      id: "c2",
      code: "ANTIGO",
      discountType: "FIXED",
      value: 500,
      validFrom: "2026-12-01T00:00:00.000Z",
      validUntil: "2027-01-01T00:00:00.000Z",
      isActive: true,
      maxDiscountAoa: null,
      minOrderValueAoa: null,
      maxTotalUses: null,
      maxUsesPerCustomer: null,
      firstOrderOnly: false,
      confirmedUses: 4,
      availability: "AVAILABLE",
    };
    const [general, ofCompany] = adminCouponListSchema.parse([
      { ...base, companyId: null },
      { ...base, companyId: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f" },
    ]);
    expect(general).toMatchObject({
      description: null,
      visibility: "PRIVATE",
      segment: "ALL",
      usage: null,
      confirmedUses: 4,
    });
    expect(ofCompany?.segment).toBe("COMPANIES");
  });
});

describe("service levels", () => {
  it("reads the urgency fee in cents and drops the deprecated multiplier", () => {
    expect(
      serviceLevelsSchema.parse({
        serviceLevels: [{ code: "express", name: "Express", multiplier: 1, urgencyFeeAoa: 2500 }],
      }),
    ).toEqual([{ code: "express", name: "Express", urgencyFeeCents: 250_000 }]);
  });

  it("still reads an older backend, with a multiplier and no fee", () => {
    expect(
      serviceLevelsSchema.parse({
        serviceLevels: [{ code: "EXPRESS", name: "Express", multiplier: 1.35 }],
      }),
    ).toEqual([{ code: "EXPRESS", name: "Express", urgencyFeeCents: null }]);
  });
});

describe("form helpers", () => {
  it("keeps the seconds of a datetime-local value", () => {
    expect(luandaDateTimeField.parse("2027-01-31T23:59:30")).toBe("2027-01-31T23:59:30+01:00");
    expect(luandaDateTimeField.safeParse("31/01/2027").success).toBe(false);
  });

  it("reads text fields as strings and unticked boxes as undefined", () => {
    const data = new FormData();
    data.set("name", "Moto");
    data.set("isHeavyFreight", "on");
    expect(formFields(data, ["name", "code"], ["isHeavyFreight", "isTruckCategory"])).toEqual({
      name: "Moto",
      code: "",
      isHeavyFreight: "on",
      isTruckCategory: undefined,
    });
  });
});
