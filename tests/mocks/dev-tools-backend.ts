import { http } from "msw";
import { envelope, problem } from "./envelope";
import { MOCK_FREIGHTS, MOCK_IDS, MOCK_RECIPIENT_PHONE } from "./mock-ids";

/**
 * Fake dev tools of the admin API (outbox, freights) and the support chat, for the outbox and
 * freights screens (F2, F3). Stateful like the admin backend: other fake routes record the SMS
 * they would send (`recordOutboxMessage`), as the real backend does. `resetDevToolsBackend()`
 * runs after each unit test. Shapes follow the backend: freight prices and payments in decimal
 * kwanzas, freight statuses in lowercase, dates as ISO strings.
 */

const AT = "2026-12-24T09:30:00.000Z";

export interface MockOutboxMessage {
  id: string;
  channel: "SMS" | "EMAIL";
  to: string;
  subject: string | null;
  content: string;
  code: string | null;
  createdAt: string;
}

function initialOutbox(): MockOutboxMessage[] {
  // Newest first, as the backend lists them
  return [
    {
      id: "outbox-delivery",
      channel: "SMS",
      to: MOCK_RECIPIENT_PHONE,
      subject: null,
      content: "ToPronto: o código de entrega do frete TP-20261224-AB12CD é 482913.",
      code: "482913",
      createdAt: "2026-12-24T09:40:00.000Z",
    },
    {
      id: "outbox-email",
      channel: "EMAIL",
      to: "bruno@teste.ao",
      subject: "Código de verificação",
      content: "Código de verificação: 771204",
      code: "771204",
      createdAt: "2026-12-24T09:35:00.000Z",
    },
    {
      id: "outbox-signup",
      channel: "SMS",
      to: "+244923000111",
      subject: null,
      content: "ToPronto: o seu código de verificação é 123456. Expira em 5 minutos.",
      code: "123456",
      createdAt: "2026-12-24T09:30:00.000Z",
    },
  ];
}

interface MockParty {
  userId: string;
  name: string;
  phone: string | null;
}

interface MockAddress {
  street: string;
  referencePoint: string;
  city: string | null;
  lat: number;
  lng: number;
}

interface MockStatusEntry {
  status: string;
  note: string | null;
  locationLabel: string | null;
  lat: number | null;
  lng: number | null;
  createdAt: string;
}

/** A freight as `GET admin/dev/freights/:freightRef` returns it. */
export interface MockFreight {
  id: string;
  trackingCode: string;
  status: string;
  price: number;
  vehicleTypeCode: string;
  sender: MockParty;
  driver: (MockParty & { driverId: string; status: string }) | null;
  origin: string;
  destination: string;
  hasOpenDispute: boolean;
  hasOpenIncident: boolean;
  createdAt: string;
  updatedAt: string;
  pickup: MockAddress;
  dropoff: MockAddress;
  recipientName: string;
  recipientPhone: string;
  cargoTypeCode: string;
  shipmentTypeCode: string;
  weightKg: number;
  quantity: number;
  deliveryOption: string;
  serviceLevel: string;
  scheduledPickupAt: string | null;
  matchingAttempts: number;
  vehicle: { id: string; plate: string } | null;
  statusHistory: MockStatusEntry[];
  payments: {
    id: string;
    status: string;
    method: string;
    amountAoa: number;
    grossAmountAoa: number;
    commissionAoa: number;
    payoutAoa: number;
    paidOutAt: string | null;
    failureReason: string | null;
    createdAt: string;
  }[];
  deliveryCode: {
    status: string;
    attempts: number;
    resendCount: number;
    lastSentAt: string;
    usedAt: string | null;
  } | null;
  deliveryProof: { status: string; flaggedForReview: boolean; deliveredAt: string } | null;
}

/** One line of a freight chat, as the admin, customer and driver chat routes return it. */
export interface MockChatMessage {
  id: string;
  freightId: string;
  type: string;
  senderRole: string | null;
  senderName: string | null;
  text: string | null;
  quickReplyCode: string | null;
  photoUrl: string | null;
  location: { lat: number; lng: number } | null;
  createdAt: string;
}

function party(userId: string, name: string, phone: string): MockParty {
  return { userId, name, phone };
}

function createState() {
  const sender = party(MOCK_IDS.customer, "Ana Lopes", "+244923000111");
  const inTransit: MockFreight = {
    id: MOCK_FREIGHTS.inTransit.id,
    trackingCode: MOCK_FREIGHTS.inTransit.trackingCode,
    status: "in_transit",
    price: 9053.5,
    vehicleTypeCode: "carrinha",
    sender,
    driver: {
      ...party(MOCK_IDS.driver, "Bruno Mendes", "+244923000222"),
      driverId: "driver-bruno",
      status: "ON_DELIVERY",
    },
    origin: "Rua da Missão, Luanda",
    destination: "Avenida 21 de Janeiro, Luanda",
    hasOpenDispute: false,
    hasOpenIncident: true,
    createdAt: AT,
    updatedAt: "2026-12-24T09:40:00.000Z",
    pickup: {
      street: "Rua da Missão",
      referencePoint: "Junto ao mercado",
      city: "Luanda",
      lat: -8.8147,
      lng: 13.2302,
    },
    dropoff: {
      street: "Avenida 21 de Janeiro",
      referencePoint: "",
      city: "Luanda",
      lat: -8.8601,
      lng: 13.2389,
    },
    recipientName: "Carlos Dias",
    recipientPhone: MOCK_RECIPIENT_PHONE,
    cargoTypeCode: "geral",
    shipmentTypeCode: "pacote",
    weightKg: 120.5,
    quantity: 2,
    deliveryOption: "send_now",
    serviceLevel: "express",
    scheduledPickupAt: null,
    matchingAttempts: 1,
    vehicle: { id: MOCK_IDS.vehicle, plate: "LD-12-34-AB" },
    statusHistory: [
      {
        status: "searching_driver",
        note: null,
        locationLabel: null,
        lat: null,
        lng: null,
        createdAt: AT,
      },
      {
        status: "driver_assigned",
        note: null,
        locationLabel: null,
        lat: null,
        lng: null,
        createdAt: "2026-12-24T09:32:00.000Z",
      },
      {
        status: "in_transit",
        note: "Viagem iniciada",
        locationLabel: "Rua da Missão",
        lat: -8.8147,
        lng: 13.2302,
        createdAt: "2026-12-24T09:40:00.000Z",
      },
    ],
    payments: [
      {
        id: "payment-hold",
        status: "hold",
        method: "wallet",
        amountAoa: 9053.5,
        grossAmountAoa: 9053.5,
        commissionAoa: 1358.03,
        payoutAoa: 7695.47,
        paidOutAt: null,
        failureReason: null,
        createdAt: AT,
      },
    ],
    deliveryCode: {
      status: "ACTIVE",
      attempts: 0,
      resendCount: 0,
      lastSentAt: "2026-12-24T09:40:00.000Z",
      usedAt: null,
    },
    deliveryProof: null,
  };

  const searching: MockFreight = {
    ...inTransit,
    id: MOCK_FREIGHTS.searching.id,
    trackingCode: MOCK_FREIGHTS.searching.trackingCode,
    status: "searching_driver",
    price: 4500,
    driver: null,
    hasOpenIncident: false,
    updatedAt: "2026-12-24T09:31:00.000Z",
    vehicle: null,
    statusHistory: [inTransit.statusHistory[0]!],
    payments: [],
    deliveryCode: null,
  };

  return {
    outbox: initialOutbox(),
    freights: [inTransit, searching],
    chats: {
      [MOCK_FREIGHTS.inTransit.id]: [
        {
          id: "chat-1",
          freightId: MOCK_FREIGHTS.inTransit.id,
          type: "system",
          senderRole: null,
          senderName: null,
          text: "Transportador atribuído",
          quickReplyCode: null,
          photoUrl: null,
          location: null,
          createdAt: "2026-12-24T09:32:00.000Z",
        },
        {
          id: "chat-2",
          freightId: MOCK_FREIGHTS.inTransit.id,
          type: "text",
          senderRole: "customer",
          senderName: "Ana Lopes",
          text: "A carga está no portão.",
          quickReplyCode: null,
          photoUrl: null,
          location: null,
          createdAt: "2026-12-24T09:33:00.000Z",
        },
        {
          id: "chat-3",
          freightId: MOCK_FREIGHTS.inTransit.id,
          type: "location",
          senderRole: "driver",
          senderName: "Bruno Mendes",
          text: null,
          quickReplyCode: null,
          photoUrl: null,
          location: { lat: -8.8147, lng: 13.2302 },
          createdAt: "2026-12-24T09:38:00.000Z",
        },
      ],
    } as Record<string, MockChatMessage[]>,
  };
}

let state = createState();
let outboxCounter = 0;

export function resetDevToolsBackend(): void {
  state = createState();
}

/** Records an SMS or email the fake backend "sent", newest first, like the real outbox. */
export function recordOutboxMessage(
  message: Omit<MockOutboxMessage, "id" | "createdAt">,
): MockOutboxMessage {
  outboxCounter += 1;
  const entry = {
    ...message,
    id: `outbox-${Date.now()}-${outboxCounter}`,
    createdAt: new Date().toISOString(),
  };
  state.outbox.unshift(entry);
  return entry;
}

/** A fresh copy of a fake freight as `GET admin/dev/freights/:freightRef` returns it. */
export function mockFreightPayload(id: string): MockFreight {
  const freight = createState().freights.find((item) => item.id === id);
  if (!freight) throw new Error(`No fake freight with id ${id}`);
  return freight;
}

/** A fresh copy of the fake chat of a freight, oldest first. */
export function mockChatPayload(id: string): MockChatMessage[] {
  return createState().chats[id] ?? [];
}

/** A freight another fake API created (the customer persona orders it). */
export function addMockFreight(freight: MockFreight): void {
  state.freights.unshift(freight);
  state.chats[freight.id] = [];
}

/** The live fake freight: the persona routes change it as the trip goes on. */
export function findMockFreight(id: string): MockFreight | undefined {
  return state.freights.find((freight) => freight.id === id);
}

/** Every live fake freight, newest first (matching reads it to find offers). */
export function listMockFreights(): readonly MockFreight[] {
  return state.freights;
}

/** The live chat of a freight, oldest first. */
export function getMockChat(freightId: string): MockChatMessage[] {
  state.chats[freightId] ??= [];
  return state.chats[freightId];
}

/** Same matching as the backend: the end of the phone's digits, or part of the email. */
function matchesRecipient(to: string, query: string | null): boolean {
  if (!query) return true;
  if (query.includes("@")) return to.toLowerCase().includes(query.toLowerCase());
  const digits = query.replace(/\D/g, "");
  return digits !== "" && to.replace(/\D/g, "").endsWith(digits);
}

const API = "*/api/v1/admin";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function summary(freight: MockFreight) {
  return {
    id: freight.id,
    trackingCode: freight.trackingCode,
    status: freight.status,
    price: freight.price,
    vehicleTypeCode: freight.vehicleTypeCode,
    sender: freight.sender,
    driver: freight.driver,
    origin: freight.origin,
    destination: freight.destination,
    hasOpenDispute: freight.hasOpenDispute,
    hasOpenIncident: freight.hasOpenIncident,
    createdAt: freight.createdAt,
    updatedAt: freight.updatedAt,
  };
}

export const devToolsBackendHandlers = [
  http.get(`${API}/dev/outbox`, ({ request }) => {
    const url = new URL(request.url);
    const to = url.searchParams.get("to");
    if (to !== null && to.trim().length < 3) {
      return problem(
        400,
        "VALIDATION_ERROR",
        "Indique pelo menos 3 caracteres do telefone ou do email.",
      );
    }
    const channel = url.searchParams.get("channel");
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const messages = state.outbox
      .filter((message) => !channel || message.channel === channel)
      .filter((message) => matchesRecipient(message.to, to))
      .slice(0, limit);
    return envelope(messages, "Mensagens da caixa de saída obtidas com sucesso.");
  }),

  http.get(`${API}/dev/freights`, ({ request }) => {
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    const status = url.searchParams.get("status");
    // Most recently updated first, as the backend lists them
    const freights = [...state.freights]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter(
        (freight) =>
          !userId || freight.sender.userId === userId || freight.driver?.userId === userId,
      )
      .filter((freight) => !status || freight.status === status)
      .map(summary);
    return envelope(freights, "Fretes obtidos com sucesso.");
  }),

  http.get(`${API}/dev/freights/:freightRef`, ({ params }) => {
    const reference = String(params.freightRef);
    const freight = state.freights.find((item) =>
      UUID.test(reference)
        ? item.id === reference.toLowerCase()
        : item.trackingCode === reference.toUpperCase(),
    );
    if (!freight) return problem(404, "DEV_FREIGHT_NOT_FOUND", "Frete não encontrado.");
    return envelope(freight, "Frete obtido com sucesso.");
  }),

  http.get(`${API}/freights/:freightId/chat`, ({ params }) => {
    const freightId = String(params.freightId);
    if (!state.freights.some((freight) => freight.id === freightId)) {
      return problem(404, "FREIGHT_NOT_FOUND", "Frete não encontrado.");
    }
    return envelope(
      { freightId, writable: false, quickReplies: [], messages: getMockChat(freightId) },
      "Histórico do chat obtido com sucesso.",
    );
  }),
];
