import { http, HttpResponse } from "msw";
import { envelope, problem } from "./envelope";

/**
 * Fake backend for the admin catalog routes (PR-C1 to PR-C4): vehicle, cargo, shipment and
 * document types, document sets and coupons. It keeps state and refuses what the real backend
 * refuses (codes taken, system codes, activation without tariff, last compatible vehicle, empty
 * customer KYC, expired coupons); tests/setup.ts calls `resetCatalogBackend()` after each test.
 * Money in whole kwanzas, dates as ISO strings, as the backend sends them.
 */

const DAY_MS = 86_400_000;

interface MockVehicleType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  maxCapacityKg: number;
  maxVolumeM3: number | null;
  isHeavyFreight: boolean;
  isTruckCategory: boolean;
  basePriceAoa: number;
  pricePerKmAoa: number;
  isActive: boolean;
}

interface MockCargoType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  maxWeightKg: number;
  isActive: boolean;
  compatibleCodes: string[];
}

interface MockSimpleType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

interface MockDocumentType extends MockSimpleType {
  requiresBackPhoto: boolean;
  requiresExpirationDate: boolean;
  requiresCategory: boolean;
}

interface MockRule {
  role: "DRIVER" | "CUSTOMER";
  vehicleTypeCode: string | null;
  documentTypeCode: string;
  isRequired: boolean;
}

interface MockUsageTally {
  confirmedUses: number;
  /** The discount given (the platform cost), in kwanzas with cents. */
  costAoa: number;
}

interface MockCoupon {
  id: string;
  code: string;
  description: string | null;
  visibility: "PUBLIC" | "PRIVATE";
  segment: "ALL" | "INDIVIDUALS" | "COMPANIES";
  discountType: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  maxDiscountAoa: number | null;
  minOrderValueAoa: number | null;
  maxTotalUses: number | null;
  maxUsesPerCustomer: number | null;
  firstOrderOnly: boolean;
  companyId: string | null;
  usage: { individuals: MockUsageTally; companies: MockUsageTally };
}

const NO_USAGE = () => ({
  individuals: { confirmedUses: 0, costAoa: 0 },
  companies: { confirmedUses: 0, costAoa: 0 },
});

export const SYSTEM_CODES = {
  cargo: ["medio"],
  shipment: ["urbano", "interprovincial"],
  document: ["bilhete_identidade", "certidao_comercial"],
} as const;

function vehicleType(
  code: string,
  name: string,
  overrides: Partial<MockVehicleType> = {},
): MockVehicleType {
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
    basePriceAoa: 2000,
    pricePerKmAoa: 300,
    isActive: true,
    ...overrides,
  };
}

function documentType(
  code: string,
  name: string,
  overrides: Partial<MockDocumentType> = {},
): MockDocumentType {
  return {
    id: `document-type-${code}`,
    code,
    name,
    description: null,
    isActive: true,
    requiresBackPhoto: false,
    requiresExpirationDate: false,
    requiresCategory: false,
    ...overrides,
  };
}

function createState() {
  const now = Date.now();
  return {
    vehicleTypes: [
      vehicleType("moto", "Motorizada", {
        maxCapacityKg: 100,
        basePriceAoa: 1500,
        pricePerKmAoa: 250,
      }),
      vehicleType("carrinha", "Carrinha", { maxCapacityKg: 1500, isHeavyFreight: true }),
      vehicleType("camiao", "Camião", {
        maxCapacityKg: 30000,
        isHeavyFreight: true,
        isTruckCategory: true,
        basePriceAoa: 25000,
        pricePerKmAoa: 2200,
      }),
    ],
    cargoTypes: [
      {
        id: "cargo-type-medio",
        code: "medio",
        name: "Médio Porte",
        description: null,
        maxWeightKg: 500,
        isActive: true,
        compatibleCodes: [],
      },
      {
        id: "cargo-type-FTL",
        code: "FTL",
        name: "Carga Completa (FTL)",
        description: null,
        maxWeightKg: 40000,
        isActive: true,
        compatibleCodes: ["camiao"],
      },
    ] as MockCargoType[],
    shipmentTypes: [
      {
        id: "shipment-urbano",
        code: "urbano",
        name: "Transporte Urbano",
        description: null,
        isActive: true,
      },
      {
        id: "shipment-interprovincial",
        code: "interprovincial",
        name: "Transporte Interprovincial",
        description: null,
        isActive: true,
      },
      {
        id: "shipment-expresso",
        code: "expresso",
        name: "Expresso na cidade",
        description: "Entrega no mesmo dia",
        isActive: false,
      },
    ] as MockSimpleType[],
    documentTypes: [
      documentType("bilhete_identidade", "Bilhete de Identidade", { requiresBackPhoto: true }),
      documentType("carta_conducao", "Carta de Condução", {
        requiresBackPhoto: true,
        requiresExpirationDate: true,
        requiresCategory: true,
      }),
      documentType("livrete", "Livrete", { requiresExpirationDate: true }),
      documentType("passaporte", "Passaporte", { requiresExpirationDate: true }),
    ],
    rules: [
      {
        role: "DRIVER",
        vehicleTypeCode: null,
        documentTypeCode: "bilhete_identidade",
        isRequired: true,
      },
      {
        role: "DRIVER",
        vehicleTypeCode: null,
        documentTypeCode: "carta_conducao",
        isRequired: true,
      },
      { role: "DRIVER", vehicleTypeCode: "camiao", documentTypeCode: "livrete", isRequired: true },
      { role: "CUSTOMER", vehicleTypeCode: null, documentTypeCode: "passaporte", isRequired: true },
    ] as MockRule[],
    coupons: [
      {
        id: "coupon-bemvindo",
        code: "BEMVINDO10",
        description: "10 % no primeiro frete, até 1 500 Kz",
        visibility: "PUBLIC",
        segment: "ALL",
        discountType: "PERCENT",
        value: 10,
        validFrom: new Date(now - 10 * DAY_MS).toISOString(),
        validUntil: new Date(now + 60 * DAY_MS).toISOString(),
        isActive: true,
        maxDiscountAoa: 1500,
        minOrderValueAoa: null,
        maxTotalUses: 100,
        maxUsesPerCustomer: 1,
        firstOrderOnly: true,
        companyId: null,
        usage: {
          individuals: { confirmedUses: 2, costAoa: 2250.5 },
          companies: { confirmedUses: 1, costAoa: 1500 },
        },
      },
      {
        id: "coupon-velho",
        code: "VELHO5",
        description: null,
        visibility: "PRIVATE",
        segment: "ALL",
        discountType: "FIXED",
        value: 500,
        validFrom: new Date(now - 90 * DAY_MS).toISOString(),
        validUntil: new Date(now - 30 * DAY_MS).toISOString(),
        isActive: false,
        maxDiscountAoa: null,
        minOrderValueAoa: 5000,
        maxTotalUses: null,
        maxUsesPerCustomer: null,
        firstOrderOnly: false,
        companyId: null,
        usage: {
          individuals: { confirmedUses: 12, costAoa: 6000 },
          companies: { confirmedUses: 0, costAoa: 0 },
        },
      },
    ] as MockCoupon[],
    nextId: 1,
  };
}

let state = createState();

export function resetCatalogBackend(): void {
  state = createState();
}

const ADMIN = "*/api/v1/admin/catalog";

function validationError(errors: { field: string; message: string }[]) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "Validation failed",
      code: "VALIDATION_ERROR",
      errors,
    },
    { status: 400, headers: { "Content-Type": "application/problem+json" } },
  );
}

function newId(prefix: string): string {
  state.nextId += 1;
  return `${prefix}-${state.nextId}`;
}

const lower = (code: string | null) => code?.toLowerCase() ?? null;

// Vehicle types ----------------------------------------------------------------------------

function vehicleDto(type: MockVehicleType) {
  return { ...type, hasTariff: type.basePriceAoa > 0 && type.pricePerKmAoa > 0 };
}

function onlyCompatibleFor(code: string): string[] {
  return state.cargoTypes
    .filter((cargo) => cargo.isActive && cargo.compatibleCodes.length > 0)
    .filter((cargo) => {
      const active = cargo.compatibleCodes.filter(
        (compatible) => state.vehicleTypes.find((type) => type.code === compatible)?.isActive,
      );
      return active.length === 1 && active[0] === code;
    })
    .map((cargo) => cargo.code);
}

function findVehicle(code: string) {
  return state.vehicleTypes.find((type) => type.code === code);
}

const vehicleHandlers = [
  http.get(`${ADMIN}/vehicle-types`, () =>
    envelope(
      state.vehicleTypes.map((type) => ({
        ...vehicleDto(type),
        usage: {
          vehicleCount: type.code === "moto" ? 4 : 0,
          activeFreightCount: 0,
          documentRuleCount: state.rules.filter((rule) => lower(rule.vehicleTypeCode) === type.code)
            .length,
          onlyCompatibleForCargoTypeCodes: onlyCompatibleFor(type.code),
        },
      })),
      "Tipos de veículo obtidos com sucesso.",
    ),
  ),

  http.post(`${ADMIN}/vehicle-types`, async ({ request }) => {
    const body = (await request.json()) as Partial<MockVehicleType> & {
      code: string;
      name: string;
    };
    if (findVehicle(body.code)) {
      return problem(
        409,
        "VEHICLE_TYPE_CODE_TAKEN",
        `Já existe um tipo de veículo com o código '${body.code}'.`,
      );
    }
    const created = vehicleType(body.code, body.name, {
      ...body,
      id: newId("vehicle-type"),
      basePriceAoa: 0,
      pricePerKmAoa: 0,
      isActive: false,
    });
    state.vehicleTypes.push(created);
    return HttpResponse.json(
      {
        message:
          "Tipo de veículo criado, inativo e sem tarifa. Defina a tarifa e os documentos exigidos antes de o ativar.",
        data: vehicleDto(created),
      },
      { status: 201 },
    );
  }),

  http.patch(`${ADMIN}/vehicle-types/:code`, async ({ params, request }) => {
    const type = findVehicle(String(params.code));
    if (!type)
      return problem(
        404,
        "VEHICLE_TYPE_NOT_FOUND",
        `Tipo de veículo '${String(params.code)}' não encontrado.`,
      );
    Object.assign(type, await request.json());
    return envelope(vehicleDto(type), "Tipo de veículo atualizado.");
  }),

  http.put(`${ADMIN}/vehicle-types/:code/tariff`, async ({ params, request }) => {
    const type = findVehicle(String(params.code));
    if (!type) return problem(404, "VEHICLE_TYPE_NOT_FOUND", "Tipo de veículo não encontrado.");
    const body = (await request.json()) as { basePriceAoa: number; pricePerKmAoa: number };
    if (body.basePriceAoa > 10_000_000) {
      return validationError([
        { field: "basePriceAoa", message: "Cada valor da tarifa vai até 10 000 000 AOA." },
      ]);
    }
    Object.assign(type, body);
    return envelope(
      vehicleDto(type),
      "Tarifa gravada. Aplica-se às cotações novas; as já emitidas mantêm o preço.",
    );
  }),

  http.post(`${ADMIN}/vehicle-types/:code/activate`, ({ params }) => {
    const type = findVehicle(String(params.code));
    if (!type) return problem(404, "VEHICLE_TYPE_NOT_FOUND", "Tipo de veículo não encontrado.");
    if (!(type.basePriceAoa > 0 && type.pricePerKmAoa > 0)) {
      return problem(
        422,
        "VEHICLE_TYPE_TARIFF_MISSING",
        `Defina a tarifa do tipo de veículo '${type.code}' (UC-ADM-11) antes de o ativar.`,
      );
    }
    type.isActive = true;
    const hasRules = state.rules.some((rule) => lower(rule.vehicleTypeCode) === type.code);
    return envelope(
      {
        vehicleType: vehicleDto(type),
        warnings:
          type.isTruckCategory && !hasRules
            ? [
                {
                  code: "NO_TRUCK_DOCUMENT_RULES",
                  message: "Camião sem documentos próprios: só se pedem os de todos os motoristas.",
                },
              ]
            : [],
      },
      "Tipo de veículo ativo.",
    );
  }),

  http.post(`${ADMIN}/vehicle-types/:code/deactivate`, async ({ params, request }) => {
    const type = findVehicle(String(params.code));
    if (!type) return problem(404, "VEHICLE_TYPE_NOT_FOUND", "Tipo de veículo não encontrado.");
    const text = await request.text();
    const { confirm } = (text ? JSON.parse(text) : {}) as { confirm?: boolean };
    const affected = onlyCompatibleFor(type.code);
    if (affected.length > 0 && confirm !== true) {
      return problem(
        409,
        "VEHICLE_TYPE_LAST_COMPATIBLE",
        `O tipo de veículo '${type.code}' é o único compatível ativo de: ${affected.join(", ")}. Confirme para o desativar.`,
      );
    }
    type.isActive = false;
    return envelope(
      { vehicleType: vehicleDto(type), affectedCargoTypeCodes: affected },
      "Tipo de veículo inativo. Veículos e fretes existentes não mudam.",
    );
  }),
];

// Cargo and shipment types -----------------------------------------------------------------

function cargoDto(cargo: MockCargoType) {
  const compatibleVehicleTypes = cargo.compatibleCodes.map((code) => {
    const type = findVehicle(code);
    return { code, name: type?.name ?? code, isActive: type?.isActive ?? false };
  });
  return {
    id: cargo.id,
    code: cargo.code,
    name: cargo.name,
    description: cargo.description,
    maxWeightKg: cargo.maxWeightKg,
    isActive: cargo.isActive,
    isSystemCode: (SYSTEM_CODES.cargo as readonly string[]).includes(cargo.code),
    restrictsVehicleTypes: cargo.compatibleCodes.length > 0,
    compatibleVehicleTypes,
    hasActiveVehicleType:
      cargo.compatibleCodes.length === 0
        ? state.vehicleTypes.some((type) => type.isActive)
        : compatibleVehicleTypes.some((type) => type.isActive),
  };
}

function findCargo(code: string) {
  return state.cargoTypes.find((cargo) => cargo.code === code);
}

function shipmentDto(shipment: MockSimpleType) {
  return {
    ...shipment,
    isSystemCode: (SYSTEM_CODES.shipment as readonly string[]).includes(shipment.code),
  };
}

function systemCodeProblem(code: string) {
  return problem(
    409,
    "CATALOG_CODE_REQUIRED_BY_SYSTEM",
    `O código '${code}' é usado pelo sistema e não pode ser desativado.`,
  );
}

const cargoAndShipmentHandlers = [
  http.get(`${ADMIN}/cargo-types`, () =>
    envelope(state.cargoTypes.map(cargoDto), "Tipos de carga obtidos com sucesso."),
  ),

  http.post(`${ADMIN}/cargo-types`, async ({ request }) => {
    const body = (await request.json()) as Omit<
      MockCargoType,
      "id" | "isActive" | "compatibleCodes"
    >;
    const existing = state.cargoTypes.find((cargo) => lower(cargo.code) === lower(body.code));
    if (existing) {
      return problem(
        409,
        "CARGO_TYPE_CODE_TAKEN",
        `Já existe um tipo de carga com o código '${existing.code}'.`,
      );
    }
    const created: MockCargoType = {
      ...body,
      id: newId("cargo-type"),
      isActive: true,
      compatibleCodes: [],
    };
    state.cargoTypes.push(created);
    return HttpResponse.json(
      {
        message:
          "Tipo de carga criado. Defina os tipos de veículo compatíveis, se a carga não puder ir em qualquer veículo.",
        data: cargoDto(created),
      },
      { status: 201 },
    );
  }),

  http.patch(`${ADMIN}/cargo-types/:code`, async ({ params, request }) => {
    const cargo = findCargo(String(params.code));
    if (!cargo) return problem(404, "CARGO_TYPE_NOT_FOUND", "Tipo de carga não encontrado.");
    Object.assign(cargo, await request.json());
    return envelope(cargoDto(cargo), "Tipo de carga atualizado.");
  }),

  http.put(`${ADMIN}/cargo-types/:code/compatible-vehicle-types`, async ({ params, request }) => {
    const cargo = findCargo(String(params.code));
    if (!cargo) return problem(404, "CARGO_TYPE_NOT_FOUND", "Tipo de carga não encontrado.");
    const { vehicleTypeCodes } = (await request.json()) as { vehicleTypeCodes: string[] };
    const inactive = vehicleTypeCodes.filter((code) => !findVehicle(code)?.isActive);
    if (inactive.length > 0) {
      return problem(
        422,
        "COMPATIBLE_VEHICLE_TYPE_INVALID",
        `Só se podem escolher tipos de veículo ativos do catálogo (inativos: ${inactive.join(", ")}).`,
      );
    }
    cargo.compatibleCodes = vehicleTypeCodes;
    return envelope(
      cargoDto(cargo),
      "Tipos de veículo compatíveis gravados. Valem para os pedidos novos.",
    );
  }),

  http.post(`${ADMIN}/cargo-types/:code/:operation`, ({ params }) => {
    const cargo = findCargo(String(params.code));
    if (!cargo) return problem(404, "CARGO_TYPE_NOT_FOUND", "Tipo de carga não encontrado.");
    const activate = params.operation === "activate";
    if (!activate && (SYSTEM_CODES.cargo as readonly string[]).includes(cargo.code)) {
      return systemCodeProblem(cargo.code);
    }
    cargo.isActive = activate;
    const dto = cargoDto(cargo);
    return envelope(
      {
        cargoType: dto,
        warnings:
          activate && !dto.hasActiveVehicleType
            ? [
                {
                  code: "NO_ACTIVE_VEHICLE_TYPE",
                  message: "Nenhum tipo de veículo ativo pode levar esta carga.",
                },
              ]
            : [],
      },
      activate ? "Tipo de carga ativo." : "Tipo de carga inativo. Os pedidos existentes não mudam.",
    );
  }),

  http.get(`${ADMIN}/shipment-types`, () =>
    envelope(state.shipmentTypes.map(shipmentDto), "Tipos de envio obtidos com sucesso."),
  ),

  http.post(`${ADMIN}/shipment-types`, async ({ request }) => {
    const body = (await request.json()) as Omit<MockSimpleType, "id" | "isActive">;
    if (state.shipmentTypes.some((shipment) => shipment.code === body.code)) {
      return problem(
        409,
        "SHIPMENT_TYPE_CODE_TAKEN",
        `Já existe um tipo de envio com o código '${body.code}'.`,
      );
    }
    const created = { ...body, id: newId("shipment"), isActive: true };
    state.shipmentTypes.push(created);
    return HttpResponse.json(
      {
        message: "Tipo de envio criado. Não muda o preço: só o interprovincial tem taxas próprias.",
        data: shipmentDto(created),
      },
      { status: 201 },
    );
  }),

  http.patch(`${ADMIN}/shipment-types/:code`, async ({ params, request }) => {
    const shipment = state.shipmentTypes.find((item) => item.code === params.code);
    if (!shipment) return problem(404, "SHIPMENT_TYPE_NOT_FOUND", "Tipo de envio não encontrado.");
    Object.assign(shipment, await request.json());
    return envelope(shipmentDto(shipment), "Tipo de envio atualizado.");
  }),

  http.post(`${ADMIN}/shipment-types/:code/:operation`, ({ params }) => {
    const shipment = state.shipmentTypes.find((item) => item.code === params.code);
    if (!shipment) return problem(404, "SHIPMENT_TYPE_NOT_FOUND", "Tipo de envio não encontrado.");
    const activate = params.operation === "activate";
    if (!activate && (SYSTEM_CODES.shipment as readonly string[]).includes(shipment.code)) {
      return systemCodeProblem(shipment.code);
    }
    shipment.isActive = activate;
    return envelope(
      shipmentDto(shipment),
      activate ? "Tipo de envio ativo." : "Tipo de envio inativo. Os pedidos existentes não mudam.",
    );
  }),
];

// Document types and sets -------------------------------------------------------------------

function documentDto(type: MockDocumentType) {
  return {
    ...type,
    isSystemCode: (SYSTEM_CODES.document as readonly string[]).includes(type.code),
  };
}

function findDocument(code: string) {
  return state.documentTypes.find((type) => type.code === code);
}

function activeCustomerDocuments(): string[] {
  return state.rules
    .filter((rule) => rule.role === "CUSTOMER" && findDocument(rule.documentTypeCode)?.isActive)
    .map((rule) => rule.documentTypeCode);
}

function customerKycProblem() {
  return problem(
    422,
    "CUSTOMER_KYC_DOCUMENT_REQUIRED",
    "O KYC do cliente precisa de pelo menos um tipo de documento ativo.",
  );
}

function groupsOf(role: "DRIVER" | "CUSTOMER") {
  const groups = new Map<string, MockRule[]>();
  for (const rule of state.rules.filter((item) => item.role === role)) {
    const key = lower(rule.vehicleTypeCode) ?? "";
    groups.set(key, [...(groups.get(key) ?? []), rule]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)))
    .map(([key, rules]) => {
      const vehicle = key === "" ? undefined : findVehicle(key);
      return {
        vehicleTypeCode: key === "" ? null : key,
        vehicleTypeName: vehicle?.name ?? null,
        vehicleTypeIsActive: key === "" ? null : (vehicle?.isActive ?? false),
        documents: rules.map((rule) => {
          const type = findDocument(rule.documentTypeCode);
          return {
            documentTypeCode: rule.documentTypeCode,
            documentTypeName: type?.name ?? rule.documentTypeCode,
            isRequired: rule.isRequired,
            documentTypeIsActive: type?.isActive ?? false,
          };
        }),
      };
    });
}

const documentHandlers = [
  http.get(`${ADMIN}/document-types`, () =>
    envelope(
      state.documentTypes.map((type) => ({
        ...documentDto(type),
        usage: {
          driverRuleCount: state.rules.filter(
            (rule) => rule.role === "DRIVER" && rule.documentTypeCode === type.code,
          ).length,
          customerRuleCount: state.rules.filter(
            (rule) => rule.role === "CUSTOMER" && rule.documentTypeCode === type.code,
          ).length,
        },
      })),
      "Tipos de documento obtidos com sucesso.",
    ),
  ),

  http.post(`${ADMIN}/document-types`, async ({ request }) => {
    const body = (await request.json()) as MockDocumentType;
    if (findDocument(body.code)) {
      return problem(
        409,
        "DOCUMENT_TYPE_CODE_TAKEN",
        `Já existe um tipo de documento com o código '${body.code}'.`,
      );
    }
    const created = documentType(body.code, body.name, { ...body, id: newId("document-type") });
    state.documentTypes.push(created);
    return HttpResponse.json(
      {
        message:
          "Tipo de documento criado. Adicione-o aos documentos exigidos para que seja pedido.",
        data: documentDto(created),
      },
      { status: 201 },
    );
  }),

  http.patch(`${ADMIN}/document-types/:code`, async ({ params, request }) => {
    const type = findDocument(String(params.code));
    if (!type) return problem(404, "DOCUMENT_TYPE_NOT_FOUND", "Tipo de documento não encontrado.");
    Object.assign(type, await request.json());
    return envelope(documentDto(type), "Tipo de documento atualizado. Vale para os envios novos.");
  }),

  http.post(`${ADMIN}/document-types/:code/:operation`, ({ params }) => {
    const type = findDocument(String(params.code));
    if (!type) return problem(404, "DOCUMENT_TYPE_NOT_FOUND", "Tipo de documento não encontrado.");
    const activate = params.operation === "activate";
    if (!activate && (SYSTEM_CODES.document as readonly string[]).includes(type.code)) {
      return systemCodeProblem(type.code);
    }
    if (!activate) {
      const remaining = activeCustomerDocuments().filter((code) => code !== type.code);
      if (activeCustomerDocuments().includes(type.code) && remaining.length === 0) {
        return customerKycProblem();
      }
    }
    type.isActive = activate;
    return envelope(
      documentDto(type),
      activate
        ? "Tipo de documento ativo."
        : "Tipo de documento inativo. As regras e os documentos já enviados ficam.",
    );
  }),

  http.get(`${ADMIN}/document-requirements`, ({ request }) => {
    const role = new URL(request.url).searchParams.get("role");
    if (role !== "DRIVER" && role !== "CUSTOMER") {
      return validationError([{ field: "role", message: "Indique o perfil: DRIVER ou CUSTOMER." }]);
    }
    return envelope({ role, groups: groupsOf(role) }, "Documentos exigidos obtidos com sucesso.");
  }),

  http.put(`${ADMIN}/document-requirements`, async ({ request }) => {
    const body = (await request.json()) as {
      role: "DRIVER" | "CUSTOMER";
      vehicleTypeCode: string | null;
      documents: { documentTypeCode: string; isRequired: boolean }[];
    };
    const inactive = body.documents
      .map((document) => document.documentTypeCode)
      .filter((code) => !findDocument(code)?.isActive);
    if (inactive.length > 0) {
      return problem(
        422,
        "DOCUMENT_TYPE_INVALID",
        `Só se podem exigir tipos de documento ativos (inativos: ${inactive.join(", ")}).`,
      );
    }
    if (body.role === "CUSTOMER" && body.documents.length === 0) return customerKycProblem();
    const key = lower(body.vehicleTypeCode);
    const previous = state.rules.filter(
      (rule) => rule.role === body.role && lower(rule.vehicleTypeCode) === key,
    );
    state.rules = [
      ...state.rules.filter(
        (rule) => !(rule.role === body.role && lower(rule.vehicleTypeCode) === key),
      ),
      ...body.documents.map((document) => ({
        role: body.role,
        vehicleTypeCode: body.vehicleTypeCode,
        ...document,
      })),
    ];
    const group = groupsOf(body.role).find((item) => item.vehicleTypeCode === key);
    return envelope(
      {
        role: body.role,
        group,
        addedRequiredDocumentCodes: body.documents
          .filter(
            (document) =>
              document.isRequired &&
              !previous.some(
                (rule) => rule.isRequired && rule.documentTypeCode === document.documentTypeCode,
              ),
          )
          .map((document) => document.documentTypeCode),
        removedDocumentCodes: previous
          .map((rule) => rule.documentTypeCode)
          .filter((code) => !body.documents.some((document) => document.documentTypeCode === code)),
      },
      "Documentos exigidos gravados. Valem para os registos e ciclos de verificação novos.",
    );
  }),
];

// Coupons -----------------------------------------------------------------------------------

function confirmedUsesOf(coupon: MockCoupon): number {
  return coupon.usage.individuals.confirmedUses + coupon.usage.companies.confirmedUses;
}

function availabilityOf(coupon: MockCoupon): string {
  const now = Date.now();
  if (!coupon.isActive) return "INACTIVE";
  if (Date.parse(coupon.validFrom) > now) return "SCHEDULED";
  if (Date.parse(coupon.validUntil) < now) return "EXPIRED";
  if (coupon.maxTotalUses !== null && confirmedUsesOf(coupon) >= coupon.maxTotalUses)
    return "EXHAUSTED";
  return "AVAILABLE";
}

/** `AdminCouponMapper`: `confirmedUses` is the total of the split by segment. */
function couponDto(coupon: MockCoupon) {
  const { individuals, companies } = coupon.usage;
  return {
    ...coupon,
    confirmedUses: confirmedUsesOf(coupon),
    usage: { individuals, companies, totalCostAoa: individuals.costAoa + companies.costAoa },
    availability: availabilityOf(coupon),
  };
}

function findCoupon(code: string) {
  return state.coupons.find((coupon) => coupon.code === code.toUpperCase());
}

/** The backend's `CouponTermsPolicy`, enough to test the 422 with one issue per field. */
function termIssues(coupon: MockCoupon): { field: string; message: string }[] {
  const issues: { field: string; message: string }[] = [];
  if (coupon.discountType === "PERCENT" && (coupon.value <= 0 || coupon.value > 100)) {
    issues.push({
      field: "value",
      message: "A percentagem tem de ser maior que 0 e no máximo 100.",
    });
  }
  if (Date.parse(coupon.validUntil) <= Date.parse(coupon.validFrom)) {
    issues.push({
      field: "validUntil",
      message: "A data de fim tem de ser posterior à data de início.",
    });
  } else if (Date.parse(coupon.validUntil) <= Date.now()) {
    issues.push({ field: "validUntil", message: "A data de fim já passou." });
  }
  if (coupon.companyId !== null && coupon.segment !== "COMPANIES") {
    issues.push({
      field: "segment",
      message: "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).",
    });
  }
  return issues;
}

function termsProblem(issues: { field: string; message: string }[]) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Unprocessable Entity",
      status: 422,
      detail: issues.map((issue) => issue.message).join(" "),
      code: "COUPON_TERMS_INVALID",
      details: { issues },
    },
    { status: 422, headers: { "Content-Type": "application/problem+json" } },
  );
}

function expiredProblem(coupon: MockCoupon) {
  return problem(
    409,
    "COUPON_EXPIRED_NOT_EDITABLE",
    `O cupão '${coupon.code}' expirou e já não se edita nem se ativa. Crie um cupão novo.`,
  );
}

type CouponBody = Partial<Omit<MockCoupon, "id" | "usage">>;

const couponHandlers = [
  http.get(`${ADMIN}/coupons`, () =>
    envelope(state.coupons.map(couponDto), "Cupões obtidos com sucesso."),
  ),

  http.post(`${ADMIN}/coupons`, async ({ request }) => {
    const body = (await request.json()) as CouponBody & { code: string };
    if (findCoupon(body.code)) {
      return problem(409, "COUPON_CODE_TAKEN", `Já existe um cupão com o código '${body.code}'.`);
    }
    const coupon: MockCoupon = {
      id: newId("coupon"),
      code: body.code.toUpperCase(),
      description: body.description || null,
      visibility: body.visibility ?? "PRIVATE",
      // No segment: ALL, or COMPANIES for the coupon of one company
      segment: body.segment ?? (body.companyId ? "COMPANIES" : "ALL"),
      discountType: body.discountType ?? "PERCENT",
      value: body.discountType === "FREE_SHIPPING" ? 0 : (body.value ?? 0),
      validFrom: body.validFrom ?? new Date().toISOString(),
      validUntil: body.validUntil ?? new Date().toISOString(),
      isActive: true,
      maxDiscountAoa: body.maxDiscountAoa ?? null,
      minOrderValueAoa: body.minOrderValueAoa ?? null,
      maxTotalUses: body.maxTotalUses ?? null,
      maxUsesPerCustomer: body.maxUsesPerCustomer ?? null,
      firstOrderOnly: body.firstOrderOnly ?? false,
      companyId: body.companyId ?? null,
      usage: NO_USAGE(),
    };
    const issues = termIssues(coupon);
    if (issues.length > 0) return termsProblem(issues);
    state.coupons.unshift(coupon);
    return HttpResponse.json(
      { message: "Cupão criado e ativo.", data: couponDto(coupon) },
      { status: 201 },
    );
  }),

  http.patch(`${ADMIN}/coupons/:code`, async ({ params, request }) => {
    const coupon = findCoupon(String(params.code));
    if (!coupon)
      return problem(404, "COUPON_NOT_FOUND", `Cupão '${String(params.code)}' não encontrado.`);
    if (Date.parse(coupon.validUntil) < Date.now()) return expiredProblem(coupon);
    const body = (await request.json()) as CouponBody;
    // A company without a segment moves the coupon to COMPANIES
    if (body.companyId && body.segment === undefined) body.segment = "COMPANIES";
    if (body.description === "") body.description = null;
    const next: MockCoupon = { ...coupon, ...body };
    if (next.discountType === "FREE_SHIPPING" && body.value === undefined) next.value = 0;
    const issues = termIssues(next);
    if (issues.length > 0) return termsProblem(issues);
    Object.assign(coupon, next);
    return envelope(
      couponDto(coupon),
      "Cupão atualizado. Vale para as cotações e os pedidos novos.",
    );
  }),

  http.post(`${ADMIN}/coupons/:code/:operation`, ({ params }) => {
    const coupon = findCoupon(String(params.code));
    if (!coupon) return problem(404, "COUPON_NOT_FOUND", "Cupão não encontrado.");
    const activate = params.operation === "activate";
    if (activate && Date.parse(coupon.validUntil) < Date.now()) return expiredProblem(coupon);
    coupon.isActive = activate;
    return envelope(
      couponDto(coupon),
      activate ? "Cupão ativo." : "Cupão inativo. Os pedidos já confirmados mantêm o desconto.",
    );
  }),
];

export const catalogBackendHandlers = [
  ...vehicleHandlers,
  ...cargoAndShipmentHandlers,
  ...documentHandlers,
  ...couponHandlers,
];
