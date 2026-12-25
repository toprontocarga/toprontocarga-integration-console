// @vitest-environment node
import { http, HttpResponse } from "msw";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCargoType } from "@/features/catalogs/actions/create-cargo-type";
import { createCoupon } from "@/features/catalogs/actions/create-coupon";
import { createDocumentType } from "@/features/catalogs/actions/create-document-type";
import { createShipmentType } from "@/features/catalogs/actions/create-shipment-type";
import { createVehicleType } from "@/features/catalogs/actions/create-vehicle-type";
import { replaceDocumentRequirements } from "@/features/catalogs/actions/replace-document-requirements";
import { setCargoTypeActive } from "@/features/catalogs/actions/set-cargo-type-active";
import { setCargoTypeCompatibleVehicleTypes } from "@/features/catalogs/actions/set-cargo-type-compatible-vehicle-types";
import { setCouponActive } from "@/features/catalogs/actions/set-coupon-active";
import { setDocumentTypeActive } from "@/features/catalogs/actions/set-document-type-active";
import { setShipmentTypeActive } from "@/features/catalogs/actions/set-shipment-type-active";
import { setVehicleTypeActive } from "@/features/catalogs/actions/set-vehicle-type-active";
import { setVehicleTypeTariff } from "@/features/catalogs/actions/set-vehicle-type-tariff";
import { updateCargoType } from "@/features/catalogs/actions/update-cargo-type";
import { updateCoupon } from "@/features/catalogs/actions/update-coupon";
import { updateDocumentType } from "@/features/catalogs/actions/update-document-type";
import { updateShipmentType } from "@/features/catalogs/actions/update-shipment-type";
import { updateVehicleType } from "@/features/catalogs/actions/update-vehicle-type";
import { FIELDS_REFUSED_MESSAGE } from "@/lib/actions/action-result";
import { logger } from "@/lib/logger";
import { server } from "@/tests/mocks/node";

type Fields = Record<string, string | readonly string[]>;

function form(fields: Fields = {}): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const item of typeof value === "string" ? [value] : value) data.append(name, item);
  }
  return data;
}

/** Captures the JSON body of the next request with this method. */
function captureBody(method: string): { body: unknown } {
  const captured: { body: unknown } = { body: undefined };
  server.events.on("request:start", async ({ request }) => {
    if (request.method === method) {
      const text = await request.clone().text();
      captured.body = text ? JSON.parse(text) : undefined;
    }
  });
  return captured;
}

const vehicleForm = {
  code: "camiao_grua",
  name: "Camião grua",
  description: "",
  iconUrl: "",
  maxCapacityKg: "12000",
  maxVolumeM3: "",
  isTruckCategory: "on",
};

const couponForm = {
  code: "verao25",
  description: "",
  segment: "ALL",
  discountType: "PERCENT",
  value: "12,5",
  validFrom: "",
  validUntil: "2099-12-31T23:59",
  maxDiscountAoa: "2000",
  minOrderValueAoa: "",
  maxTotalUses: "100",
  maxUsesPerCustomer: "1",
  companyId: "",
};

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
  vi.spyOn(logger, "error").mockImplementation(() => {});
});

afterEach(() => {
  server.events.removeAllListeners();
});

describe("vehicle type actions", () => {
  it("creates a vehicle type, inactive and without tariff, and refreshes the page", async () => {
    const captured = captureBody("POST");
    const result = await createVehicleType(null, form(vehicleForm));

    expect(result).toEqual({
      data: { code: "camiao_grua" },
      message:
        "Tipo de veículo criado, inativo e sem tarifa. Defina a tarifa e os documentos exigidos antes de o ativar.",
    });
    expect(captured.body).toEqual({
      code: "camiao_grua",
      name: "Camião grua",
      description: null,
      iconUrl: null,
      maxCapacityKg: 12000,
      maxVolumeM3: null,
      isHeavyFreight: false,
      isTruckCategory: true,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("checks the form before calling the backend", async () => {
    const result = await createVehicleType(null, form({ ...vehicleForm, code: "Camião" }));
    expect(result.error?.code).toEqual([
      "O código usa só letras minúsculas, algarismos e _ (2 a 40 caracteres).",
    ]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("shows a code already taken under the code field", async () => {
    const result = await createVehicleType(null, form({ ...vehicleForm, code: "moto" }));
    expect(result.error).toEqual({
      code: ["Já existe um tipo de veículo com o código 'moto'."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("refuses an activation without tariff, then warns about a truck without documents", async () => {
    await createVehicleType(null, form(vehicleForm));

    const blocked = await setVehicleTypeActive("camiao_grua", true, null, form());
    expect(blocked.error?.general).toEqual([
      "Defina a tarifa do tipo de veículo 'camiao_grua' (UC-ADM-11) antes de o ativar.",
    ]);

    const captured = captureBody("PUT");
    const tariff = await setVehicleTypeTariff(
      "camiao_grua",
      null,
      form({ basePriceAoa: "30000", pricePerKmAoa: "2500" }),
    );
    expect(tariff.data).toEqual({ code: "camiao_grua" });
    expect(captured.body).toEqual({ basePriceAoa: 30000, pricePerKmAoa: 2500 });

    const activated = await setVehicleTypeActive("camiao_grua", true, null, form());
    expect(activated).toEqual({
      data: {
        warnings: ["Camião sem documentos próprios: só se pedem os de todos os motoristas."],
      },
      message: "Tipo de veículo ativo.",
    });
  });

  it("asks for confirmation before leaving a cargo type without a vehicle", async () => {
    const refused = await setVehicleTypeActive("camiao", false, null, form());
    expect(refused.error?.confirm).toEqual([
      "O tipo de veículo 'camiao' é o único compatível ativo de: FTL. Confirme para o desativar.",
    ]);
    expect(refused.error?.general).toEqual(refused.error?.confirm);

    const captured = captureBody("POST");
    const confirmed = await setVehicleTypeActive("camiao", false, null, form({ confirm: "true" }));
    expect(captured.body).toEqual({ confirm: true });
    expect(confirmed).toEqual({
      data: { warnings: ["Ficaram sem veículo compatível ativo: FTL."] },
      message: "Tipo de veículo inativo. Veículos e fretes existentes não mudam.",
    });
  });

  it("deactivates without warnings when no cargo type depends on the vehicle", async () => {
    const result = await setVehicleTypeActive("moto", false, null, form());
    expect(result.data).toEqual({ warnings: [] });
  });

  it("updates a vehicle type and keeps the tariff limits of the form", async () => {
    const updated = await updateVehicleType(
      "moto",
      null,
      form({ ...vehicleForm, name: "Mota", maxCapacityKg: "120,5" }),
    );
    expect(updated).toEqual({ data: { code: "moto" }, message: "Tipo de veículo atualizado." });

    const tooHigh = await setVehicleTypeTariff(
      "moto",
      null,
      form({ basePriceAoa: "10000001", pricePerKmAoa: "1" }),
    );
    expect(tooHigh.error?.basePriceAoa).toBeDefined();
  });

  it("shows the backend validation errors under the tariff fields", async () => {
    server.use(
      http.put("*/api/v1/admin/catalog/vehicle-types/:code/tariff", () =>
        HttpResponse.json(
          {
            status: 400,
            detail: "Validation failed",
            code: "VALIDATION_ERROR",
            errors: [{ field: "pricePerKmAoa", message: "Number must be greater than 0" }],
          },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    const result = await setVehicleTypeTariff(
      "moto",
      null,
      form({ basePriceAoa: "1000", pricePerKmAoa: "100" }),
    );
    expect(result.error).toEqual({
      pricePerKmAoa: ["Number must be greater than 0"],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("refuses a code that is not a catalog code without calling the backend", async () => {
    const results = await Promise.all([
      updateVehicleType("../coupons", null, form(vehicleForm)),
      setVehicleTypeTariff("a b", null, form()),
      setVehicleTypeActive("x", true, null, form()),
    ]);
    for (const result of results) {
      expect(result).toEqual({ error: { general: ["Código de catálogo inválido."] } });
    }
  });
});

describe("cargo and shipment type actions", () => {
  it("creates a cargo type and refuses a code taken in other capitals", async () => {
    const created = await createCargoType(
      null,
      form({ code: "Fragil", name: "Frágil", description: "Vidro", maxWeightKg: "300" }),
    );
    expect(created.data).toEqual({ code: "Fragil" });

    const taken = await createCargoType(
      null,
      form({ code: "ftl", name: "Outro", description: "", maxWeightKg: "10" }),
    );
    expect(taken.error).toEqual({
      code: ["Já existe um tipo de carga com o código 'FTL'."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("updates a cargo type and its compatible vehicles", async () => {
    const updated = await updateCargoType(
      "FTL",
      null,
      form({ code: "FTL", name: "Carga completa", description: "", maxWeightKg: "38000" }),
    );
    expect(updated.data).toEqual({ code: "FTL" });

    const captured = captureBody("PUT");
    const compatible = await setCargoTypeCompatibleVehicleTypes(
      "FTL",
      null,
      form({ vehicleTypeCodes: ["camiao", "carrinha"] }),
    );
    expect(compatible).toEqual({
      data: { code: "FTL" },
      message: "Tipos de veículo compatíveis gravados. Valem para os pedidos novos.",
    });
    expect(captured.body).toEqual({ vehicleTypeCodes: ["camiao", "carrinha"] });
  });

  it("shows an inactive vehicle under the compatible vehicles", async () => {
    await setVehicleTypeActive("moto", false, null, form());
    const result = await setCargoTypeCompatibleVehicleTypes(
      "FTL",
      null,
      form({ vehicleTypeCodes: ["moto"] }),
    );
    expect(result.error).toEqual({
      vehicleTypeCodes: [
        "Só se podem escolher tipos de veículo ativos do catálogo (inativos: moto).",
      ],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("refuses to deactivate a cargo code the system uses", async () => {
    const result = await setCargoTypeActive("medio", false, null, form());
    expect(result.error?.general).toEqual([
      "O código 'medio' é usado pelo sistema e não pode ser desativado.",
    ]);
  });

  it("warns when an activated cargo type has no active vehicle", async () => {
    await setCargoTypeActive("FTL", false, null, form());
    await setVehicleTypeActive("camiao", false, null, form());

    const result = await setCargoTypeActive("FTL", true, null, form());
    expect(result).toEqual({
      data: { warnings: ["Nenhum tipo de veículo ativo pode levar esta carga."] },
      message: "Tipo de carga ativo.",
    });
  });

  it("creates, edits and activates shipment types, but keeps the system ones", async () => {
    const created = await createShipmentType(
      null,
      form({ code: "noturno", name: "Noturno", description: "" }),
    );
    expect(created.data).toEqual({ code: "noturno" });

    const taken = await createShipmentType(
      null,
      form({ code: "urbano", name: "Urbano 2", description: "" }),
    );
    expect(taken.error?.code).toEqual(["Já existe um tipo de envio com o código 'urbano'."]);

    const updated = await updateShipmentType(
      "expresso",
      null,
      form({ name: "Expresso", description: "Mesmo dia" }),
    );
    expect(updated.message).toBe("Tipo de envio atualizado.");

    expect(await setShipmentTypeActive("expresso", true, null, form())).toEqual({
      data: { warnings: [] },
      message: "Tipo de envio ativo.",
    });
    const system = await setShipmentTypeActive("urbano", false, null, form());
    expect(system.error?.general).toEqual([
      "O código 'urbano' é usado pelo sistema e não pode ser desativado.",
    ]);
  });
});

describe("document actions", () => {
  it("creates and edits document types", async () => {
    const captured = captureBody("POST");
    const created = await createDocumentType(
      null,
      form({ code: "nif", name: "NIF", description: "", requiresBackPhoto: "on" }),
    );
    expect(created.data).toEqual({ code: "nif" });
    expect(captured.body).toEqual({
      code: "nif",
      name: "NIF",
      description: null,
      requiresBackPhoto: true,
      requiresExpirationDate: false,
      requiresCategory: false,
    });

    const taken = await createDocumentType(
      null,
      form({ code: "livrete", name: "Livrete", description: "" }),
    );
    expect(taken.error?.code).toEqual(["Já existe um tipo de documento com o código 'livrete'."]);

    const updated = await updateDocumentType(
      "livrete",
      null,
      form({ name: "Livrete do veículo", description: "", requiresExpirationDate: "on" }),
    );
    expect(updated.message).toBe("Tipo de documento atualizado. Vale para os envios novos.");
  });

  it("refuses to leave the customer KYC without an active document", async () => {
    const result = await setDocumentTypeActive("passaporte", false, null, form());
    expect(result.error?.general).toEqual([
      "O KYC do cliente precisa de pelo menos um tipo de documento ativo.",
    ]);
    const other = await setDocumentTypeActive("livrete", false, null, form());
    expect(other.data).toEqual({ warnings: [] });
  });

  it("replaces a driver set and lists the new mandatory documents", async () => {
    const captured = captureBody("PUT");
    const result = await replaceDocumentRequirements(
      null,
      form({
        role: "DRIVER",
        vehicleTypeCode: "camiao",
        documents: ["livrete", "passaporte"],
        "required:passaporte": "on",
      }),
    );
    expect(captured.body).toEqual({
      role: "DRIVER",
      vehicleTypeCode: "camiao",
      documents: [
        { documentTypeCode: "livrete", isRequired: false },
        { documentTypeCode: "passaporte", isRequired: true },
      ],
    });
    expect(result).toEqual({
      data: {
        warnings: ["Obrigatórios novos (só para registos e verificações novos): passaporte."],
      },
      message:
        "Documentos exigidos gravados. Valem para os registos e ciclos de verificação novos.",
    });
  });

  it("checks the customer set in the form and the inactive documents in the backend", async () => {
    const empty = await replaceDocumentRequirements(null, form({ role: "CUSTOMER" }));
    expect(empty.error?.documents).toEqual([
      "O KYC do cliente precisa de pelo menos um documento.",
    ]);

    await setDocumentTypeActive("livrete", false, null, form());
    const inactive = await replaceDocumentRequirements(
      null,
      form({ role: "DRIVER", vehicleTypeCode: "", documents: ["livrete"] }),
    );
    expect(inactive.error).toEqual({
      documents: ["Só se podem exigir tipos de documento ativos (inativos: livrete)."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });
});

describe("coupon actions", () => {
  it("creates a coupon in capitals, with the Luanda time zone", async () => {
    const captured = captureBody("POST");
    const result = await createCoupon(null, form(couponForm));

    expect(result).toEqual({ data: { code: "VERAO25" }, message: "Cupão criado e ativo." });
    expect(captured.body).toEqual({
      code: "VERAO25",
      description: null,
      visibility: "PRIVATE",
      segment: "ALL",
      discountType: "PERCENT",
      value: 12.5,
      validUntil: "2099-12-31T23:59:00+01:00",
      maxDiscountAoa: 2000,
      minOrderValueAoa: null,
      maxTotalUses: 100,
      maxUsesPerCustomer: 1,
      firstOrderOnly: false,
      companyId: null,
    });
  });

  it("sends no value for free shipping", async () => {
    const captured = captureBody("POST");
    await createCoupon(
      null,
      form({ ...couponForm, code: "PORTES", discountType: "FREE_SHIPPING", value: "" }),
    );
    expect(captured.body).not.toHaveProperty("value");
  });

  it("shows the code taken and the backend term issues under their fields", async () => {
    const taken = await createCoupon(null, form({ ...couponForm, code: "bemvindo10" }));
    expect(taken.error).toEqual({
      code: ["Já existe um cupão com o código 'BEMVINDO10'."],
      general: [FIELDS_REFUSED_MESSAGE],
    });

    const past = await createCoupon(null, form({ ...couponForm, validUntil: "2020-01-01T10:00" }));
    expect(past.error).toEqual({
      validUntil: ["A data de fim tem de ser posterior à data de início."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("shows an unknown company under the company field", async () => {
    server.use(
      http.post("*/api/v1/admin/catalog/coupons", () =>
        HttpResponse.json(
          {
            status: 422,
            detail: "A empresa indicada não existe.",
            code: "COUPON_COMPANY_NOT_FOUND",
          },
          { status: 422, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    const result = await createCoupon(
      null,
      form({
        ...couponForm,
        segment: "COMPANIES",
        companyId: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f",
      }),
    );
    expect(result.error).toEqual({
      companyId: ["A empresa indicada não existe."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("creates a public coupon for individual customers, with its description", async () => {
    const captured = captureBody("POST");
    const result = await createCoupon(
      null,
      form({
        ...couponForm,
        code: "PARTICULARES",
        description: "Só para particulares",
        visibility: "on",
        segment: "INDIVIDUALS",
      }),
    );
    expect(result.data).toEqual({ code: "PARTICULARES" });
    expect(captured.body).toMatchObject({
      description: "Só para particulares",
      visibility: "PUBLIC",
      segment: "INDIVIDUALS",
    });
  });

  it("shows the backend refusal of the segment under the segment field", async () => {
    const companyId = "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f";
    // The fake answers like the backend to a body that skips the check of the form
    const response = await fetch("http://admin-api/api/v1/admin/catalog/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "ACME",
        discountType: "PERCENT",
        value: 5,
        validUntil: "2099-01-01T00:00:00+01:00",
        companyId,
        segment: "INDIVIDUALS",
      }),
    });
    const problem = (await response.json()) as { code: string; details: unknown };
    expect(response.status).toBe(422);
    expect(problem).toMatchObject({
      code: "COUPON_TERMS_INVALID",
      details: {
        issues: [
          {
            field: "segment",
            message: "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).",
          },
        ],
      },
    });

    server.use(
      http.patch("*/api/v1/admin/catalog/coupons/:code", () =>
        HttpResponse.json(problem, {
          status: 422,
          headers: { "Content-Type": "application/problem+json" },
        }),
      ),
    );
    const result = await updateCoupon(
      "BEMVINDO10",
      null,
      form({ ...couponForm, validFrom: "2026-01-01T00:00" }),
    );
    expect(result.error).toEqual({
      segment: ["Um cupão de uma empresa específica é do segmento COMPANIES (empresas)."],
      general: [FIELDS_REFUSED_MESSAGE],
    });
  });

  it("moves the coupon of a company to the companies segment when no segment is sent", async () => {
    const companyId = "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f";
    const post = (body: object) =>
      fetch("http://admin-api/api/v1/admin/catalog/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    const created = await post({
      code: "ACME",
      discountType: "PERCENT",
      value: 5,
      validUntil: "2099-01-01T00:00:00+01:00",
      companyId,
    });
    expect(((await created.json()) as { data: { segment: string } }).data).toMatchObject({
      segment: "COMPANIES",
      visibility: "PRIVATE",
      confirmedUses: 0,
      usage: { totalCostAoa: 0 },
    });

    const patched = await fetch("http://admin-api/api/v1/admin/catalog/coupons/BEMVINDO10", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId }),
    });
    expect(((await patched.json()) as { data: { segment: string } }).data.segment).toBe(
      "COMPANIES",
    );
  });

  it("refuses the coupon of one company outside the companies segment before the request", async () => {
    const result = await createCoupon(
      null,
      form({ ...couponForm, companyId: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f" }),
    );
    expect(result.error?.segment).toEqual([
      "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).",
    ]);
  });

  it("edits an active coupon but refuses to edit or activate an expired one", async () => {
    const edited = await updateCoupon(
      "BEMVINDO10",
      null,
      form({ ...couponForm, validFrom: "2026-01-01T00:00", value: "15" }),
    );
    expect(edited).toEqual({
      data: { code: "BEMVINDO10" },
      message: "Cupão atualizado. Vale para as cotações e os pedidos novos.",
    });

    const expiredMessage =
      "O cupão 'VELHO5' expirou e já não se edita nem se ativa. Crie um cupão novo.";
    const update = await updateCoupon(
      "VELHO5",
      null,
      form({ ...couponForm, validFrom: "2026-01-01T00:00" }),
    );
    expect(update.error?.general).toEqual([expiredMessage]);
    const activate = await setCouponActive("VELHO5", true, null, form());
    expect(activate.error?.general).toEqual([expiredMessage]);
  });

  it("deactivates a coupon and refuses an invalid code", async () => {
    expect(await setCouponActive("BEMVINDO10", false, null, form())).toEqual({
      data: { warnings: [] },
      message: "Cupão inativo. Os pedidos já confirmados mantêm o desconto.",
    });
    expect(await updateCoupon("x/y", null, form(couponForm))).toEqual({
      error: { general: ["Código de catálogo inválido."] },
    });
  });
});
