import { http, HttpResponse, type PathParams } from "msw";
import {
  addMockUser,
  approvedVerification,
  createMockAccount,
  type MockUser,
} from "./admin-backend";
import {
  addMockFreight,
  findMockFreight,
  getMockChat,
  listMockFreights,
  recordOutboxMessage,
  type MockChatMessage,
  type MockFreight,
} from "./dev-tools-backend";
import { envelope, problem } from "./envelope";
import { MOCK_PERSONAS } from "./mock-ids";

/**
 * Fake test personas (dev tools PR3), the backend's driver bot (PR4) and the customer and driver
 * API routes the personas call (F4 to F6). Persona tokens are unsigned JWTs whose subject is the
 * account id; the customer and driver routes take only the tokens of a persona of their kind.
 * Freights the customer persona orders join the dev tools freights, so the freight and outbox
 * screens and the support chat see them. The trip steps answer without envelope, as the driver
 * API does. `resetPersonaBackend()` runs after the admin and dev tools resets (tests/setup.ts).
 */

const V1 = "*/api/v1";
const ADMIN = `${V1}/admin`;
const AT = "2026-12-24T09:30:00.000Z";

type PersonaKind = "CUSTOMER" | "DRIVER";
type Point = { lat: number; lng: number };

interface VehicleType {
  code: string;
  name: string;
  maxCapacityKg: number;
  basePriceAoa: number;
  pricePerKmAoa: number;
  /** Heavy freight gets a delivery code by SMS when the trip starts. */
  isHeavyFreight: boolean;
}

const VEHICLE_TYPES: readonly VehicleType[] = [
  {
    code: "moto",
    name: "Motorizada",
    maxCapacityKg: 100,
    basePriceAoa: 1500,
    pricePerKmAoa: 250,
    isHeavyFreight: false,
  },
  {
    code: "carro",
    name: "Carro",
    maxCapacityKg: 500,
    basePriceAoa: 2500,
    pricePerKmAoa: 400,
    isHeavyFreight: false,
  },
  {
    code: "carrinha",
    name: "Carrinha",
    maxCapacityKg: 1500,
    basePriceAoa: 5000,
    pricePerKmAoa: 700,
    isHeavyFreight: false,
  },
  {
    code: "camiao",
    name: "Camião",
    maxCapacityKg: 30000,
    basePriceAoa: 25000,
    pricePerKmAoa: 2200,
    isHeavyFreight: true,
  },
];

const DEFAULT_POSITION: Point = { lat: -8.8383, lng: 13.2344 };
const DEFAULT_CUSTOMER_BALANCE_AOA = 500_000;
const MATCHING_RADIUS_KM = 10;
const IN_SERVICE = [
  "driver_assigned",
  "en_route_to_pickup",
  "picked_up",
  "in_transit",
  "near_destination",
];
const DELIVERED = ["delivered", "completed"];

type MockWallet = {
  id: string;
  status: string;
  balance: number;
  heldBalance: number;
  availableBalance: number;
  currency: string;
  recentDeposits: unknown[];
  recentWithdrawals: unknown[];
};

type MockDriverProfile = {
  id: string;
  status: string;
  isVerified: boolean;
  rating: number;
  lastOnlineAt: string | null;
  position: { lat: number; lng: number; updatedAt: string | null } | null;
  suspendedAt: string | null;
  suspendedUntil: string | null;
  suspensionReason: string | null;
  isSuspended: boolean;
  vehicles: {
    id: string;
    plate: string;
    vehicleTypeCode: string;
    vehicleTypeName: string;
    capacityKg: number;
    verified: boolean;
    createdAt: string;
  }[];
};

interface PersonaRecord {
  user: MockUser;
  kind: PersonaKind;
  label: string | null;
  createdAt: string;
  wallet: MockWallet;
  driver: MockDriverProfile | null;
}

interface MockAddress extends Point {
  id: string;
  customerId: string;
  street: string;
  referencePoint: string;
  city: string | null;
}

interface MockQuote {
  id: string;
  customerId: string;
  pickup: Point;
  dropoff: Point;
  vehicleType: VehicleType;
  weightKg: number;
  priceAoa: number;
}

interface MockRating {
  stars: number;
  comment: string | null;
  createdAt: string;
}

interface MockBotSimulation {
  id: string;
  driverUserId: string;
  status: string;
  phase: string;
  requestedFreightRef: string | null;
  freight: { id: string; trackingCode: string } | null;
  settings: { legSeconds: number; pauseSeconds: number; waitForOfferMinutes: number };
  route: null;
  position: Point | null;
  legPoint: number;
  pointsPerLeg: number;
  step: number;
  offerDeadline: string | null;
  tripStartedAt: string | null;
  deliveryCodeChecks: number;
  events: { at: string; phase: string; message: string }[];
  error: { code: string; message: string } | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

let counter = 0;

function nextNumber(): number {
  counter += 1;
  return counter;
}

const now = () => new Date().toISOString();

function createState() {
  return {
    /** Newest first. */
    personas: [] as PersonaRecord[],
    addresses: new Map<string, MockAddress>(),
    quotes: new Map<string, MockQuote>(),
    /** Freight id → when "Registar a chegada" ran (the status stays "en_route_to_pickup"). */
    arrivals: new Map<string, string>(),
    /** Freight id → delivery code sent by SMS when the trip started. */
    deliveryCodes: new Map<string, string>(),
    /** `${freightId}:driver` is the driver's rating of the customer; `:customer` the reverse. */
    ratings: new Map<string, MockRating>(),
    /** Newest first. */
    simulations: [] as MockBotSimulation[],
  };
}

let state = createState();

interface NewPersona {
  kind: PersonaKind;
  userId?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  label?: string | null;
  initialBalanceAoa?: number;
  vehicleType?: VehicleType;
  position?: Point;
  createdAt?: string;
}

function addPersona(input: NewPersona): PersonaRecord {
  const number = nextNumber();
  const userId = input.userId ?? crypto.randomUUID();
  const phone = input.phone ?? `+244900${String(100_000 + number).slice(-6)}`;
  const firstName = input.firstName ?? "Persona";
  const lastName =
    input.lastName ?? `${input.kind === "DRIVER" ? "Motorista" : "Cliente"} ${number}`;
  const createdAt = input.createdAt ?? now();

  const user = createMockAccount(userId, firstName, lastName, phone, input.kind);
  user.email = `persona.${phone.slice(-6)}@personas.topronto.test`;
  user.createdAt = createdAt;
  user.identityVerifications = [approvedVerification()];

  const balance =
    input.initialBalanceAoa ?? (input.kind === "CUSTOMER" ? DEFAULT_CUSTOMER_BALANCE_AOA : 0);
  const wallet: MockWallet = {
    id: `wallet-${userId}`,
    status: "active",
    balance,
    heldBalance: 0,
    availableBalance: balance,
    currency: "AOA",
    recentDeposits: [],
    recentWithdrawals: [],
  };
  user.wallet = wallet;

  let driver: MockDriverProfile | null = null;
  if (input.kind === "DRIVER") {
    const vehicleType = input.vehicleType ?? vehicleTypeOf("carro")!;
    const position = input.position ?? DEFAULT_POSITION;
    driver = {
      id: `driver-${userId}`,
      status: "OFFLINE",
      isVerified: true,
      rating: 0,
      lastOnlineAt: null,
      position: { ...position, updatedAt: createdAt },
      suspendedAt: null,
      suspendedUntil: null,
      suspensionReason: null,
      isSuspended: false,
      vehicles: [
        {
          id: crypto.randomUUID(),
          plate: `LD-${String(number).padStart(2, "0").slice(-2)}-90-PS`,
          vehicleTypeCode: vehicleType.code,
          vehicleTypeName: vehicleType.name,
          capacityKg: vehicleType.maxCapacityKg,
          verified: true,
          createdAt,
        },
      ],
    };
    user.driver = driver;
  }

  addMockUser(user);
  const record = { user, kind: input.kind, label: input.label ?? null, createdAt, wallet, driver };
  state.personas.unshift(record);
  return record;
}

function seedPersonas(): void {
  addPersona({
    kind: "CUSTOMER",
    userId: MOCK_PERSONAS.customer.userId,
    phone: MOCK_PERSONAS.customer.phone,
    firstName: "Paula",
    lastName: "Persona",
    label: "Cliente da consola",
    createdAt: AT,
  });
  addPersona({
    kind: "DRIVER",
    userId: MOCK_PERSONAS.driver.userId,
    phone: MOCK_PERSONAS.driver.phone,
    firstName: "Duarte",
    lastName: "Persona",
    label: "Motorista moto da consola",
    vehicleType: vehicleTypeOf("moto"),
    createdAt: "2026-12-24T09:31:00.000Z",
  });
}

seedPersonas();

/** Must run after `resetAdminBackend()`: the personas' accounts go back into its search. */
export function resetPersonaBackend(): void {
  state = createState();
  seedPersonas();
}

function vehicleTypeOf(code: string): VehicleType | undefined {
  return VEHICLE_TYPES.find((type) => type.code === code);
}

function findPersona(userId: string): PersonaRecord | undefined {
  return state.personas.find((record) => record.user.id === userId);
}

function personaName(record: PersonaRecord): string {
  return `${record.user.firstName} ${record.user.lastName}`;
}

/** `DevPersonaSummary` of the backend. */
function personaSummary(record: PersonaRecord) {
  return {
    userId: record.user.id,
    kind: record.kind,
    label: record.label,
    firstName: record.user.firstName,
    lastName: record.user.lastName,
    phone: record.user.phone,
    email: record.user.email,
    createdAt: record.createdAt,
    wallet: { status: record.wallet.status, balance: record.wallet.balance },
    driver: record.driver && {
      status: record.driver.status,
      vehicleTypeCodes: record.driver.vehicles
        .filter((vehicle) => vehicle.verified)
        .map((vehicle) => vehicle.vehicleTypeCode),
      position: record.driver.position && {
        lat: record.driver.position.lat,
        lng: record.driver.position.lng,
      },
    },
  };
}

function distanceKm(from: Point, to: Point): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const roundKwanzas = (value: number) => Math.round(value * 100) / 100;

function created<T>(data: T, message: string) {
  return HttpResponse.json({ message, data }, { status: 201 });
}

function invalid(detail: string) {
  return problem(400, "VALIDATION_ERROR", detail);
}

// Persona tokens: unsigned JWTs, enough for the console (it reads only the expiry).

function personaToken(record: PersonaRecord): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = {
    sub: record.user.id,
    role: record.kind,
    jti: nextNumber(),
    exp: Math.floor(Date.now() / 1000) + 600,
  };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.signature`;
}

function tokenSubject(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

/** The persona behind a request's token, for the other fake backends (support). */
export function requestPersona(
  request: Request,
  kind: PersonaKind,
): { userId: string; name: string } | null {
  const header = request.headers.get("Authorization");
  const subject = header?.startsWith("Bearer ") ? tokenSubject(header.slice(7)) : null;
  const persona = subject ? findPersona(subject) : undefined;
  if (!persona || persona.kind !== kind) return null;
  return { userId: persona.user.id, name: personaName(persona) };
}

interface PersonaContext {
  request: Request;
  params: PathParams;
  persona: PersonaRecord;
}

/** Routes of the customer or driver API: only a persona token of that kind gets in. */
function as(
  kind: PersonaKind,
  resolver: (context: PersonaContext) => Response | Promise<Response>,
) {
  return ({ request, params }: { request: Request; params: PathParams }) => {
    const header = request.headers.get("Authorization");
    const subject = header?.startsWith("Bearer ") ? tokenSubject(header.slice(7)) : null;
    const persona = subject ? findPersona(subject) : undefined;
    if (!persona) return problem(401, "UNAUTHORIZED", "Sessão inválida ou expirada.");
    if (persona.kind !== kind) {
      return problem(403, "FORBIDDEN", "Não tem permissão para aceder a este recurso.");
    }
    return resolver({ request, params, persona });
  };
}

// Freight helpers shared by both sides of the trip.

const STATUS_NOTES: Record<string, string> = {
  driver_assigned: "Transportador atribuído",
  en_route_to_pickup: "A caminho da recolha",
  picked_up: "Carga recolhida",
  in_transit: "Viagem iniciada",
  delivered: "Carga entregue",
  completed: "Serviço concluído",
};

function chatLine(
  freightId: string,
  fields: Partial<MockChatMessage> & Pick<MockChatMessage, "type">,
): MockChatMessage {
  return {
    id: `chat-${Date.now()}-${nextNumber()}`,
    freightId,
    senderRole: null,
    senderName: null,
    text: null,
    quickReplyCode: null,
    photoUrl: null,
    location: null,
    createdAt: now(),
    ...fields,
  };
}

/** A status change: history entry, system line in the chat, new `updatedAt`. */
function moveFreight(freight: MockFreight, status: string, point?: Point): void {
  const at = now();
  freight.status = status;
  freight.updatedAt = at;
  freight.statusHistory.push({
    status,
    note: STATUS_NOTES[status] ?? null,
    locationLabel: null,
    lat: point?.lat ?? null,
    lng: point?.lng ?? null,
    createdAt: at,
  });
  getMockChat(freight.id).push(
    chatLine(freight.id, { type: "system", text: STATUS_NOTES[status] ?? status }),
  );
}

function setDriverStatus(persona: PersonaRecord, status: string): void {
  if (!persona.driver) return;
  persona.driver.status = status;
  for (const freight of listMockFreights()) {
    if (freight.driver?.userId === persona.user.id) freight.driver.status = status;
  }
}

function inServiceFreight(persona: PersonaRecord): MockFreight | undefined {
  return listMockFreights().find(
    (freight) => freight.driver?.userId === persona.user.id && IN_SERVICE.includes(freight.status),
  );
}

/** The driver's own freight; any other is "not found", as the driver API answers. */
function driverFreight(persona: PersonaRecord, params: PathParams): MockFreight | undefined {
  const freight = findMockFreight(String(params.freightId));
  return freight?.driver?.userId === persona.user.id ? freight : undefined;
}

function customerFreight(persona: PersonaRecord, params: PathParams): MockFreight | undefined {
  const freight = findMockFreight(String(params.freightId));
  return freight?.sender.userId === persona.user.id ? freight : undefined;
}

const freightNotFound = () => problem(404, "FREIGHT_NOT_FOUND", "Frete não encontrado.");

function wrongStatus(freight: MockFreight) {
  return problem(
    409,
    "FREIGHT_INVALID_STATUS_TRANSITION",
    `O frete está em "${freight.status}" e não permite este passo.`,
  );
}

function readPoint(source: { latitude?: unknown; longitude?: unknown }): Point | null {
  const lat = Number(source.latitude);
  const lng = Number(source.longitude);
  if (source.latitude === undefined || source.longitude === undefined) return null;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

async function jsonPoint(request: Request): Promise<Point | null> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return readPoint(body);
}

function formPoint(form: FormData): Point | null {
  return readPoint({
    latitude: form.get("latitude") ?? undefined,
    longitude: form.get("longitude") ?? undefined,
  });
}

function hasFile(form: FormData, name: string): boolean {
  const value = form.get(name);
  return typeof value === "object" && value !== null && value.size > 0;
}

function driverStatusBody(persona: PersonaRecord) {
  const driver = persona.driver!;
  return {
    driverId: driver.id,
    userId: persona.user.id,
    status: driver.status,
    isVerified: driver.isVerified,
    inMatchingPool: driver.status === "AVAILABLE",
    lastOnlineAt: driver.lastOnlineAt,
    eligibility: {
      isAccountApproved: driver.isVerified,
      hasExpiredDocuments: false,
      isSuspended: driver.isSuspended,
      hasActiveWallet: persona.wallet.status === "active",
      hasVerifiedVehicle: driver.vehicles.some((vehicle) => vehicle.verified),
    },
    updatedAt: now(),
  };
}

function navigationTarget(address: MockFreight["pickup"]) {
  return {
    lat: address.lat,
    lng: address.lng,
    street: address.street,
    referencePoint: address.referencePoint,
    googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${address.lat},${address.lng}`,
    wazeUrl: `https://waze.com/ul?ll=${address.lat},${address.lng}&navigate=yes`,
  };
}

// Chat and rating are the same on both sides; only the role changes.

type Side = "customer" | "driver";

function chatHistory(freight: MockFreight) {
  return {
    freightId: freight.id,
    writable: !["completed", "cancelled"].includes(freight.status),
    quickReplies: [],
    messages: getMockChat(freight.id),
  };
}

async function postChatMessage(
  freight: MockFreight,
  persona: PersonaRecord,
  side: Side,
  request: Request,
) {
  if (!chatHistory(freight).writable) {
    return problem(409, "CHAT_CLOSED", "O chat deste frete já está fechado.");
  }
  const body = (await request.json().catch(() => ({}))) as { type?: unknown; text?: unknown };
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (body.type !== "text" || text.length === 0 || text.length > 1000) {
    return invalid("A mensagem tem de ter entre 1 e 1000 caracteres.");
  }
  const message = chatLine(freight.id, {
    type: "text",
    senderRole: side,
    senderName: personaName(persona),
    text,
  });
  getMockChat(freight.id).push(message);
  return created(message, "Mensagem enviada.");
}

function ratingStatus(freight: MockFreight, side: Side) {
  const rating = state.ratings.get(`${freight.id}:${side}`) ?? null;
  const delivered = DELIVERED.includes(freight.status);
  return {
    freightId: freight.id,
    canRate: delivered && rating === null,
    reason: !delivered ? "NOT_DELIVERED" : rating ? "ALREADY_RATED" : null,
    deadline: null,
    rating: rating && { stars: rating.stars, comment: rating.comment },
  };
}

async function postRating(freight: MockFreight, side: Side, request: Request) {
  const status = ratingStatus(freight, side);
  if (!status.canRate) {
    return status.reason === "ALREADY_RATED"
      ? problem(409, "RATING_ALREADY_SUBMITTED", "Este frete já foi avaliado.")
      : problem(409, "RATING_NOT_AVAILABLE", "Só é possível avaliar depois da entrega.");
  }
  const body = (await request.json().catch(() => ({}))) as { stars?: unknown; comment?: unknown };
  const stars = Number(body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return invalid("A avaliação vai de 1 a 5 estrelas.");
  }
  const comment = typeof body.comment === "string" ? body.comment.slice(0, 500) : null;
  const rating = { stars, comment, createdAt: now() };
  state.ratings.set(`${freight.id}:${side}`, rating);
  return created({ freightId: freight.id, ...rating }, "Avaliação registada.");
}

// Driver bot (dev tools PR4): state only, the steps run in the real backend's queue.

function readBotSetting(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}

function findBot(params: PathParams): MockBotSimulation | undefined {
  return state.simulations.find((simulation) => simulation.id === String(params.simulationId));
}

export const personaBackendHandlers = [
  // Personas (dev tools PR3)
  http.get(`${ADMIN}/dev/personas`, ({ request }) => {
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind");
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);
    const personas = state.personas
      .filter((record) => !kind || record.kind === kind)
      .slice(0, limit)
      .map(personaSummary);
    return envelope(personas, "Personas obtidas com sucesso.");
  }),

  http.post(`${ADMIN}/dev/personas`, async ({ request }) => {
    const body = (await request.json()) as {
      kind?: unknown;
      firstName?: string;
      lastName?: string;
      label?: string;
      initialBalanceAoa?: number;
      vehicleTypeCode?: string;
      position?: Point;
    };
    if (body.kind !== "CUSTOMER" && body.kind !== "DRIVER") {
      return invalid("kind must be one of the following values: CUSTOMER, DRIVER");
    }
    if (body.kind === "CUSTOMER" && (body.vehicleTypeCode || body.position)) {
      return invalid("O veículo e a posição só se aplicam a motoristas.");
    }
    const vehicleType = body.vehicleTypeCode ? vehicleTypeOf(body.vehicleTypeCode) : undefined;
    if (body.vehicleTypeCode && !vehicleType) {
      return problem(
        422,
        "DEV_PERSONA_VEHICLE_TYPE_UNAVAILABLE",
        `O tipo de veículo "${body.vehicleTypeCode}" não existe ou está inativo.`,
      );
    }
    const record = addPersona({
      kind: body.kind,
      firstName: body.firstName,
      lastName: body.lastName,
      label: body.label ?? null,
      initialBalanceAoa: body.initialBalanceAoa,
      vehicleType,
      position: body.position,
    });
    return created(personaSummary(record), "Persona criada.");
  }),

  http.post(`${ADMIN}/dev/personas/:userId/tokens`, ({ params }) => {
    const record = findPersona(String(params.userId));
    if (!record) {
      return problem(
        404,
        "DEV_PERSONA_NOT_FOUND",
        "Esta conta não é uma persona de teste da consola.",
      );
    }
    return envelope(
      {
        userId: record.user.id,
        role: record.kind,
        api: record.kind === "DRIVER" ? "driver-api" : "customer-api",
        accessToken: personaToken(record),
        refreshToken: `persona-refresh-${nextNumber()}`,
      },
      "Tokens da persona emitidos.",
    );
  }),

  // Driver bot (dev tools PR4)
  http.post(`${ADMIN}/dev/simulations/driver`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const persona = findPersona(String(body.driverUserId));
    if (persona?.kind !== "DRIVER") {
      return problem(
        422,
        "DEV_DRIVER_SIMULATION_DRIVER_PERSONA_REQUIRED",
        "O bot só conduz personas de motorista criadas pela consola.",
      );
    }
    const legSeconds = readBotSetting(body.legSeconds, 90, 20, 1800);
    const pauseSeconds = readBotSetting(body.pauseSeconds, 10, 0, 600);
    const waitForOfferMinutes = readBotSetting(body.waitForOfferMinutes, 10, 1, 60);
    if (legSeconds === null || pauseSeconds === null || waitForOfferMinutes === null) {
      return invalid("Os tempos do bot estão fora dos limites.");
    }
    if (
      state.simulations.some(
        (item) => item.driverUserId === persona.user.id && item.status === "RUNNING",
      )
    ) {
      return problem(
        409,
        "DEV_DRIVER_SIMULATION_ALREADY_RUNNING",
        "Já há um bot a conduzir esta persona.",
      );
    }
    if (inServiceFreight(persona)) {
      return problem(
        409,
        "DEV_DRIVER_SIMULATION_DRIVER_BUSY",
        "Esta persona já tem um frete em curso.",
      );
    }
    const freightRef = typeof body.freightRef === "string" ? body.freightRef : null;
    const freight = freightRef
      ? listMockFreights().find(
          (item) => item.id === freightRef || item.trackingCode === freightRef.toUpperCase(),
        )
      : undefined;
    if (freightRef && freight?.status !== "searching_driver") {
      return problem(
        409,
        "DEV_DRIVER_SIMULATION_FREIGHT_UNAVAILABLE",
        "O frete não existe ou já não procura motorista.",
      );
    }
    const at = now();
    const phase = freight ? "ACCEPT" : "WAITING_OFFER";
    const simulation: MockBotSimulation = {
      id: crypto.randomUUID(),
      driverUserId: persona.user.id,
      status: "RUNNING",
      phase,
      requestedFreightRef: freightRef,
      freight: freight ? { id: freight.id, trackingCode: freight.trackingCode } : null,
      settings: { legSeconds, pauseSeconds, waitForOfferMinutes },
      route: null,
      position: persona.driver?.position
        ? { lat: persona.driver.position.lat, lng: persona.driver.position.lng }
        : null,
      legPoint: 0,
      pointsPerLeg: Math.max(1, Math.round(legSeconds / 3)),
      step: 0,
      offerDeadline: new Date(Date.now() + waitForOfferMinutes * 60_000).toISOString(),
      tripStartedAt: null,
      deliveryCodeChecks: 0,
      events: [{ at, phase, message: "Bot iniciado." }],
      error: null,
      createdById: "admin-console-1",
      createdAt: at,
      updatedAt: at,
      finishedAt: null,
    };
    state.simulations.unshift(simulation);
    return created(simulation, "Bot motorista iniciado.");
  }),

  http.get(`${ADMIN}/dev/simulations/driver`, ({ request }) => {
    const limit = Math.min(Number(new URL(request.url).searchParams.get("limit") ?? 20), 50);
    return envelope(state.simulations.slice(0, limit), "Simulações obtidas com sucesso.");
  }),

  http.get(`${ADMIN}/dev/simulations/driver/:simulationId`, ({ params }) => {
    const simulation = findBot(params);
    if (!simulation) {
      return problem(404, "DEV_DRIVER_SIMULATION_NOT_FOUND", "Simulação não encontrada.");
    }
    return envelope(simulation, "Simulação obtida com sucesso.");
  }),

  http.post(`${ADMIN}/dev/simulations/driver/:simulationId/stop`, ({ params }) => {
    const simulation = findBot(params);
    if (!simulation) {
      return problem(404, "DEV_DRIVER_SIMULATION_NOT_FOUND", "Simulação não encontrada.");
    }
    if (simulation.status === "RUNNING") {
      const at = now();
      simulation.status = "STOPPED";
      simulation.updatedAt = at;
      simulation.finishedAt = at;
      simulation.events.push({ at, phase: simulation.phase, message: "Bot parado pela consola." });
    }
    return envelope(simulation, "Bot motorista parado.");
  }),

  // Driver API (role DRIVER)
  http.get(
    `${V1}/driver/status`,
    as("DRIVER", ({ persona }) =>
      envelope(driverStatusBody(persona), "Estado obtido com sucesso."),
    ),
  ),

  http.patch(
    `${V1}/driver/status/online`,
    as("DRIVER", ({ persona }) => {
      if (persona.driver!.status === "OFFLINE") {
        setDriverStatus(persona, "AVAILABLE");
        persona.driver!.lastOnlineAt = now();
      }
      return envelope(driverStatusBody(persona), "Está online e disponível para fretes.");
    }),
  ),

  http.patch(
    `${V1}/driver/status/offline`,
    as("DRIVER", ({ persona }) => {
      if (inServiceFreight(persona)) {
        return problem(
          409,
          "DRIVER_HAS_ACTIVE_FREIGHT",
          "Termine o frete em curso antes de ficar offline.",
        );
      }
      setDriverStatus(persona, "OFFLINE");
      return envelope(driverStatusBody(persona), "Está offline.");
    }),
  ),

  http.patch(
    `${V1}/driver/location`,
    as("DRIVER", async ({ persona, request }) => {
      const body = (await request.json().catch(() => ({}))) as { lat?: unknown; lng?: unknown };
      const point = readPoint({ latitude: body.lat, longitude: body.lng });
      if (!point || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) {
        return invalid("Coordenadas inválidas.");
      }
      const at = now();
      persona.driver!.position = { ...point, updatedAt: at };
      return envelope(
        {
          driverId: persona.driver!.id,
          currentLat: point.lat,
          currentLng: point.lng,
          locationUpdatedAt: at,
        },
        "Localização atualizada.",
      );
    }),
  ),

  // Before `driver/freights/:freightId`, which would take "offers" as an id
  http.get(
    `${V1}/driver/freights/offers`,
    as("DRIVER", ({ persona }) => {
      const driver = persona.driver!;
      const position = driver.position;
      if (driver.status !== "AVAILABLE" || !position || inServiceFreight(persona)) {
        return envelope([], "Ofertas obtidas com sucesso.");
      }
      const types = driver.vehicles.filter((v) => v.verified).map((v) => v.vehicleTypeCode);
      const offers = listMockFreights()
        .filter((freight) => freight.status === "searching_driver")
        .filter((freight) => types.includes(freight.vehicleTypeCode))
        .map((freight) => ({ freight, distance: distanceKm(position, freight.pickup) }))
        .filter(({ distance }) => distance <= MATCHING_RADIUS_KM)
        .map(({ freight, distance }) => ({
          freightId: freight.id,
          trackingCode: freight.trackingCode,
          price: freight.price,
          tollFee: 0,
          recipientName: freight.recipientName,
          weightKg: freight.weightKg,
          vehicleTypeId: `vehicle-type-${freight.vehicleTypeCode}`,
          pickupLat: freight.pickup.lat,
          pickupLng: freight.pickup.lng,
          distanceKm: Math.round(distance * 100) / 100,
          matchingRadiusKm: MATCHING_RADIUS_KM,
          matchingAttempts: freight.matchingAttempts,
          createdAt: freight.createdAt,
        }));
      return envelope(offers, "Ofertas obtidas com sucesso.");
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/accept`,
    as("DRIVER", ({ persona, params }) => {
      const freight = findMockFreight(String(params.freightId));
      if (!freight) return freightNotFound();
      const driver = persona.driver!;
      const vehicle = driver.vehicles.find(
        (item) => item.verified && item.vehicleTypeCode === freight.vehicleTypeCode,
      );
      if (freight.status !== "searching_driver" || !vehicle || inServiceFreight(persona)) {
        return problem(409, "FREIGHT_NOT_AVAILABLE", "Este frete já não está disponível.");
      }
      freight.driver = {
        userId: persona.user.id,
        name: personaName(persona),
        phone: persona.user.phone,
        driverId: driver.id,
        status: "ON_DELIVERY",
      };
      freight.vehicle = { id: vehicle.id, plate: vehicle.plate };
      moveFreight(freight, "driver_assigned");
      setDriverStatus(persona, "ON_DELIVERY");
      const assignedAt = freight.updatedAt;
      return envelope(
        {
          freightId: freight.id,
          trackingCode: freight.trackingCode,
          driverId: driver.id,
          status: freight.status,
          price: freight.price,
          assignedAt,
        },
        "Frete aceite com sucesso.",
      );
    }),
  ),

  http.get(
    `${V1}/driver/freights/:freightId`,
    as("DRIVER", ({ persona, params }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      return envelope(
        {
          id: freight.id,
          trackingCode: freight.trackingCode,
          status: freight.status,
          recipientName: freight.recipientName,
          pickupArrivedAt: state.arrivals.get(freight.id) ?? null,
          canGoToPickup: freight.status === "driver_assigned",
          navigation: {
            pickup: navigationTarget(freight.pickup),
            dropoff: navigationTarget(freight.dropoff),
          },
        },
        "Frete obtido com sucesso.",
      );
    }),
  ),

  // Trip steps: the result itself, without envelope
  http.post(
    `${V1}/driver/freights/:freightId/go-to-pickup`,
    as("DRIVER", async ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "driver_assigned") return wrongStatus(freight);
      const point = await jsonPoint(request);
      if (!point) return invalid("Indique a latitude e a longitude.");
      moveFreight(freight, "en_route_to_pickup", point);
      return HttpResponse.json({
        success: true,
        message: "A caminho do local de recolha.",
        freightId: freight.id,
        status: freight.status,
      });
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/arrival`,
    as("DRIVER", async ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "en_route_to_pickup" || state.arrivals.has(freight.id)) {
        return wrongStatus(freight);
      }
      const point = await jsonPoint(request);
      if (!point) return invalid("Indique a latitude e a longitude.");
      // Far from the pickup the step is flagged for review, never refused
      const flaggedForReview = distanceKm(point, freight.pickup) > 0.2;
      state.arrivals.set(freight.id, now());
      freight.updatedAt = now();
      return HttpResponse.json({
        success: true,
        message: "Chegada ao local de recolha registada.",
        flaggedForReview,
      });
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/pickup-proof`,
    as("DRIVER", async ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "en_route_to_pickup" || !state.arrivals.has(freight.id)) {
        return wrongStatus(freight);
      }
      const form = await request.formData();
      const point = formPoint(form);
      if (!hasFile(form, "photo") || !point) {
        return invalid("A prova de recolha leva a foto e a localização.");
      }
      moveFreight(freight, "picked_up", point);
      return HttpResponse.json(
        { success: true, message: "Prova de recolha registada.", status: freight.status },
        { status: 201 },
      );
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/start-trip`,
    as("DRIVER", async ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "picked_up") return wrongStatus(freight);
      const point = await jsonPoint(request);
      if (!point) return invalid("Indique a latitude e a longitude.");
      moveFreight(freight, "in_transit", point);
      if (vehicleTypeOf(freight.vehicleTypeCode)?.isHeavyFreight) {
        // Heavy freight: the recipient gets the code by SMS and gives it to the driver
        const code = String(100_000 + Math.floor(Math.random() * 900_000));
        state.deliveryCodes.set(freight.id, code);
        const sent = recordOutboxMessage({
          channel: "SMS",
          to: freight.recipientPhone,
          subject: null,
          content: `ToPronto: o código de entrega do frete ${freight.trackingCode} é ${code}.`,
          code,
        });
        freight.deliveryCode = {
          status: "ACTIVE",
          attempts: 0,
          resendCount: 0,
          lastSentAt: sent.createdAt,
          usedAt: null,
        };
      }
      return HttpResponse.json({
        success: true,
        message: "Viagem iniciada.",
        status: freight.status,
      });
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/pod`,
    as("DRIVER", async ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "in_transit" && freight.status !== "near_destination") {
        return wrongStatus(freight);
      }
      const form = await request.formData();
      const point = formPoint(form);
      const recipientName = String(form.get("recipientName") ?? "").trim();
      if (!hasFile(form, "photo") || !point || recipientName.length === 0) {
        return invalid("A prova de entrega leva a foto, quem recebeu e a localização.");
      }
      const expectedCode = state.deliveryCodes.get(freight.id);
      if (freight.deliveryCode && expectedCode) {
        if (!hasFile(form, "signature")) {
          return invalid("A entrega de carga pesada leva a assinatura de quem recebe.");
        }
        if (form.get("deliveryOtp") !== expectedCode) {
          freight.deliveryCode.attempts += 1;
          return problem(422, "DELIVERY_OTP_INVALID", "O código de entrega não está correto.");
        }
        freight.deliveryCode.status = "USED";
        freight.deliveryCode.usedAt = now();
      }
      moveFreight(freight, "delivered", point);
      setDriverStatus(persona, "AVAILABLE");
      const deliveredAt = freight.updatedAt;
      freight.deliveryProof = { status: "SUBMITTED", flaggedForReview: false, deliveredAt };
      return HttpResponse.json(
        {
          success: true,
          message: "Entrega registada com sucesso.",
          pod: { freightId: freight.id, recipientName, deliveredAt },
        },
        { status: 201 },
      );
    }),
  ),

  http.get(
    `${V1}/driver/freights/:freightId/chat`,
    as("DRIVER", ({ persona, params }) => {
      const freight = driverFreight(persona, params);
      return freight
        ? envelope(chatHistory(freight), "Histórico do chat obtido com sucesso.")
        : freightNotFound();
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/chat/messages`,
    as("DRIVER", ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      return freight ? postChatMessage(freight, persona, "driver", request) : freightNotFound();
    }),
  ),

  http.get(
    `${V1}/driver/freights/:freightId/rating`,
    as("DRIVER", ({ persona, params }) => {
      const freight = driverFreight(persona, params);
      return freight
        ? envelope(ratingStatus(freight, "driver"), "Estado da avaliação obtido.")
        : freightNotFound();
    }),
  ),

  http.post(
    `${V1}/driver/freights/:freightId/rating`,
    as("DRIVER", ({ persona, params, request }) => {
      const freight = driverFreight(persona, params);
      return freight ? postRating(freight, "driver", request) : freightNotFound();
    }),
  ),

  // Customer API (role CUSTOMER)
  http.post(
    `${V1}/customer/addresses/confirm`,
    as("CUSTOMER", async ({ persona, request }) => {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const point = readPoint({ latitude: body.lat, longitude: body.lng });
      const street = typeof body.street === "string" ? body.street.trim() : "";
      const referencePoint =
        typeof body.referencePoint === "string" ? body.referencePoint.trim() : "";
      if (!point || street.length < 2 || referencePoint.length < 3) {
        return invalid("Indique as coordenadas, a rua e o ponto de referência.");
      }
      const address: MockAddress = {
        id: crypto.randomUUID(),
        customerId: persona.user.id,
        ...point,
        street,
        referencePoint,
        city: typeof body.city === "string" ? body.city : "Luanda",
      };
      state.addresses.set(address.id, address);
      return created(address, "Endereço confirmado.");
    }),
  ),

  http.post(
    `${V1}/customer/pricing/calculate`,
    as("CUSTOMER", async ({ persona, request }) => {
      const body = (await request.json().catch(() => ({}))) as {
        pickup?: { lat?: unknown; lng?: unknown };
        dropoff?: { lat?: unknown; lng?: unknown };
        cargo?: { weightKg?: unknown; description?: unknown };
        vehicleTypeCode?: unknown;
      };
      const pickup = readPoint({ latitude: body.pickup?.lat, longitude: body.pickup?.lng });
      const dropoff = readPoint({ latitude: body.dropoff?.lat, longitude: body.dropoff?.lng });
      const weightKg = Number(body.cargo?.weightKg);
      if (!pickup || !dropoff || !(weightKg > 0)) {
        return invalid("Indique a recolha, a entrega e o peso da carga.");
      }
      const vehicleType = vehicleTypeOf(String(body.vehicleTypeCode));
      if (!vehicleType) {
        return problem(404, "VEHICLE_TYPE_NOT_FOUND", "Tipo de veículo não encontrado.");
      }
      const km = distanceKm(pickup, dropoff);
      const quote: MockQuote = {
        id: crypto.randomUUID(),
        customerId: persona.user.id,
        pickup,
        dropoff,
        vehicleType,
        weightKg,
        priceAoa: roundKwanzas(vehicleType.basePriceAoa + vehicleType.pricePerKmAoa * km),
      };
      state.quotes.set(quote.id, quote);
      return created(
        {
          id: quote.id,
          totalPriceAoa: quote.priceAoa,
          distanceKm: Math.round(km * 100) / 100,
          vehicleTypeCode: vehicleType.code,
          vehicleTypeName: vehicleType.name,
          expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        },
        "Preço calculado.",
      );
    }),
  ),

  http.post(
    `${V1}/customer/freights`,
    as("CUSTOMER", async ({ persona, request }) => {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const quote = state.quotes.get(String(body.quoteId));
      if (quote?.customerId !== persona.user.id) {
        return problem(404, "QUOTE_NOT_FOUND", "Cotação não encontrada ou expirada.");
      }
      const pickup = state.addresses.get(String(body.pickupAddressId));
      const dropoff = state.addresses.get(String(body.dropoffAddressId));
      const matches = (address: MockAddress | undefined, point: Point) =>
        address?.customerId === persona.user.id && distanceKm(address, point) < 0.05;
      if (!matches(pickup, quote.pickup) || !matches(dropoff, quote.dropoff)) {
        return problem(
          422,
          "QUOTE_ADDRESS_MISMATCH",
          "Os endereços não correspondem aos da cotação.",
        );
      }
      const recipientName = typeof body.recipientName === "string" ? body.recipientName.trim() : "";
      const phoneDigits = String(body.recipientPhone ?? "").replace(/\D/g, "");
      if (recipientName.length < 2 || phoneDigits.length < 9) {
        return invalid("Indique o nome e o telefone do destinatário.");
      }
      if (persona.wallet.availableBalance < quote.priceAoa) {
        return problem(422, "WALLET_INSUFFICIENT_BALANCE", "Saldo insuficiente na carteira.");
      }
      persona.wallet.availableBalance = roundKwanzas(
        persona.wallet.availableBalance - quote.priceAoa,
      );
      persona.wallet.heldBalance = roundKwanzas(persona.wallet.heldBalance + quote.priceAoa);

      const at = now();
      const day = at.slice(0, 10).replace(/-/g, "");
      const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
      const commission = roundKwanzas(quote.priceAoa * 0.15);
      const address = (item: MockAddress) => ({
        street: item.street,
        referencePoint: item.referencePoint,
        city: item.city,
        lat: item.lat,
        lng: item.lng,
      });
      const freight: MockFreight = {
        id: crypto.randomUUID(),
        trackingCode: `TP-${day}-${suffix}`,
        status: "searching_driver",
        price: quote.priceAoa,
        vehicleTypeCode: quote.vehicleType.code,
        sender: { userId: persona.user.id, name: personaName(persona), phone: persona.user.phone },
        driver: null,
        origin: `${pickup!.street}, ${pickup!.city ?? "Luanda"}`,
        destination: `${dropoff!.street}, ${dropoff!.city ?? "Luanda"}`,
        hasOpenDispute: false,
        hasOpenIncident: false,
        createdAt: at,
        updatedAt: at,
        pickup: address(pickup!),
        dropoff: address(dropoff!),
        recipientName,
        recipientPhone: `+244${phoneDigits.slice(-9)}`,
        cargoTypeCode: "medio",
        shipmentTypeCode: "urbano",
        weightKg: quote.weightKg,
        quantity: 1,
        deliveryOption: "send_now",
        serviceLevel: "standard",
        scheduledPickupAt: null,
        matchingAttempts: 1,
        vehicle: null,
        statusHistory: [
          {
            status: "searching_driver",
            note: null,
            locationLabel: null,
            lat: null,
            lng: null,
            createdAt: at,
          },
        ],
        payments: [
          {
            id: `payment-${nextNumber()}`,
            status: "hold",
            method: "wallet",
            amountAoa: quote.priceAoa,
            grossAmountAoa: quote.priceAoa,
            commissionAoa: commission,
            payoutAoa: roundKwanzas(quote.priceAoa - commission),
            paidOutAt: null,
            failureReason: null,
            createdAt: at,
          },
        ],
        deliveryCode: null,
        deliveryProof: null,
      };
      addMockFreight(freight);
      state.quotes.delete(quote.id);
      return created(
        {
          id: freight.id,
          trackingCode: freight.trackingCode,
          status: freight.status,
          price: freight.price,
          createdAt: at,
        },
        "Frete criado com sucesso.",
      );
    }),
  ),

  http.post(
    `${V1}/customer/freights/:freightId/confirm-receipt`,
    as("CUSTOMER", ({ persona, params }) => {
      const freight = customerFreight(persona, params);
      if (!freight) return freightNotFound();
      if (freight.status !== "delivered") {
        return problem(409, "FREIGHT_NOT_DELIVERED", "O frete ainda não foi entregue.");
      }
      moveFreight(freight, "completed");
      persona.wallet.heldBalance = roundKwanzas(persona.wallet.heldBalance - freight.price);
      persona.wallet.balance = roundKwanzas(persona.wallet.balance - freight.price);
      const hold = freight.payments[0];
      if (hold)
        freight.payments.push({
          ...hold,
          id: `payment-${nextNumber()}`,
          status: "capture",
          paidOutAt: now(),
          createdAt: now(),
        });
      return envelope(
        {
          freightId: freight.id,
          trackingCode: freight.trackingCode,
          status: freight.status,
          paymentStatus: "capture",
        },
        "Receção confirmada. O serviço está concluído.",
      );
    }),
  ),

  http.get(
    `${V1}/customer/freights/:freightId/chat`,
    as("CUSTOMER", ({ persona, params }) => {
      const freight = customerFreight(persona, params);
      return freight
        ? envelope(chatHistory(freight), "Histórico do chat obtido com sucesso.")
        : freightNotFound();
    }),
  ),

  http.post(
    `${V1}/customer/freights/:freightId/chat/messages`,
    as("CUSTOMER", ({ persona, params, request }) => {
      const freight = customerFreight(persona, params);
      return freight ? postChatMessage(freight, persona, "customer", request) : freightNotFound();
    }),
  ),

  http.get(
    `${V1}/customer/freights/:freightId/rating`,
    as("CUSTOMER", ({ persona, params }) => {
      const freight = customerFreight(persona, params);
      return freight
        ? envelope(ratingStatus(freight, "customer"), "Estado da avaliação obtido.")
        : freightNotFound();
    }),
  ),

  http.post(
    `${V1}/customer/freights/:freightId/rating`,
    as("CUSTOMER", ({ persona, params, request }) => {
      const freight = customerFreight(persona, params);
      return freight ? postRating(freight, "customer", request) : freightNotFound();
    }),
  ),
];
