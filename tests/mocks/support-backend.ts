import { http, HttpResponse } from "msw";
import type {
  SupportEventSink,
  SupportEventSource,
  SupportConversationDetail,
  SupportLiveEvent,
  SupportMessage,
} from "@/features/support";
import { envelope, problem } from "./envelope";
import { MOCK_FREIGHTS, MOCK_IDS, MOCK_SUPPORT } from "./mock-ids";
import { requestPersona } from "./persona-backend";

/**
 * Fake support backend (F7): the admin support queue (UC-ADM-22), the driver side of it
 * (UC-MOT-34), dispute tickets (UC-CLI-32) and incidents (UC-ADM-16, read only). It answers with
 * the backend's shapes and errors and plays the `/support` gateway: what the driver writes and what
 * support answers reaches every source the console's hub opened (`createMockSupportSource`), as the
 * WebSocket would. `resetSupportBackend()` runs after each unit test (tests/setup.ts).
 */

const V1 = "*/api/v1";
const ADMIN = `${V1}/admin`;
const AT = "2026-12-24T09:30:00.000Z";
const SERVICE_ADMIN = { id: "admin-console-1", name: "Consola Integração" };
const CLOSING_LINE = "Conversa encerrada pelo suporte.";

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberta",
  IN_PROGRESS: "Em atendimento",
  CLOSED: "Encerrada",
};
const PRIORITY_LABELS: Record<string, string> = { HIGH: "Alta (frete em curso)", NORMAL: "Normal" };
const ORIGIN_LABELS: Record<string, string> = {
  DRIVER: "Motorista",
  CUSTOMER: "Cliente",
  COMPANY: "Empresa",
};
const TOPIC_LABELS: Record<string, string> = {
  ACTIVE_FREIGHT: "Frete em curso",
  PAYMENTS_EARNINGS: "Pagamento / ganhos",
  DOCUMENTS: "Documentos",
  ACCOUNT: "Conta",
  OTHER: "Outro",
  SAFETY_OR_ACCIDENT: "Situação de segurança ou acidente",
};
const DISPUTE_STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberto",
  IN_REVIEW: "Em análise",
  RESOLVED: "Resolvido",
};
const DISPUTE_TRANSITIONS: Record<string, string[]> = {
  OPEN: ["IN_REVIEW", "RESOLVED"],
  IN_REVIEW: ["RESOLVED"],
  RESOLVED: [],
};

let messageCounter = 0;

function nextNumber(): number {
  messageCounter += 1;
  return messageCounter;
}

type MockConversation = Omit<
  SupportConversationDetail,
  | "originLabel"
  | "topicLabel"
  | "priorityLabel"
  | "statusLabel"
  | "messagesCount"
  | "lastMessagePreview"
>;

function message(
  conversationId: string,
  sender: { role: string; userId: string; name: string },
  text: string | null,
  createdAt: string,
  extra: Partial<SupportMessage> = {},
): SupportMessage {
  return {
    id: `support-message-${nextNumber()}`,
    conversationId,
    senderRole: sender.role,
    senderUserId: sender.userId,
    senderDisplayName: sender.name,
    text,
    photoUrls: [],
    location: null,
    createdAt,
    ...extra,
  };
}

const BRUNO = { role: "DRIVER", userId: MOCK_IDS.driver, name: "Bruno Mendes" };
const ANA = { role: "CUSTOMER", userId: MOCK_IDS.customer, name: "Ana Lopes" };
const SUPPORT = { role: "ADMIN", userId: SERVICE_ADMIN.id, name: SERVICE_ADMIN.name };

function conversation(
  fields: Pick<MockConversation, "id" | "code" | "origin" | "topic" | "priority" | "status"> &
    Partial<MockConversation>,
): MockConversation {
  return {
    requesterUserId: MOCK_IDS.driver,
    driverId: null,
    freightId: null,
    assignedAdminId: null,
    closedAt: null,
    lastMessageAt: AT,
    createdAt: AT,
    updatedAt: AT,
    messages: [],
    ...fields,
  };
}

function seedConversations(): MockConversation[] {
  const open = MOCK_SUPPORT.openConversation.id;
  const inProgress = MOCK_SUPPORT.inProgressConversation.id;
  const closed = MOCK_SUPPORT.closedConversation.id;
  return [
    conversation({
      ...MOCK_SUPPORT.openConversation,
      origin: "DRIVER",
      driverId: "driver-bruno",
      freightId: MOCK_FREIGHTS.inTransit.id,
      topic: "ACTIVE_FREIGHT",
      priority: "HIGH",
      status: "OPEN",
      lastMessageAt: "2026-12-24T10:05:00.000Z",
      createdAt: "2026-12-24T10:00:00.000Z",
      updatedAt: "2026-12-24T10:05:00.000Z",
      messages: [
        message(
          open,
          BRUNO,
          "O cliente não atende e estou parado à porta.",
          "2026-12-24T10:00:00.000Z",
        ),
        message(open, BRUNO, null, "2026-12-24T10:05:00.000Z", {
          location: { latitude: -8.8383, longitude: 13.2344 },
        }),
      ],
    }),
    conversation({
      ...MOCK_SUPPORT.inProgressConversation,
      origin: "CUSTOMER",
      requesterUserId: MOCK_IDS.customer,
      topic: "PAYMENTS_EARNINGS",
      priority: "NORMAL",
      status: "IN_PROGRESS",
      assignedAdminId: SERVICE_ADMIN.id,
      lastMessageAt: "2026-12-24T08:40:00.000Z",
      createdAt: "2026-12-24T08:00:00.000Z",
      updatedAt: "2026-12-24T08:40:00.000Z",
      messages: [
        message(
          inProgress,
          ANA,
          "Fui cobrada duas vezes pelo mesmo frete.",
          "2026-12-24T08:00:00.000Z",
          {
            photoUrls: ["https://files.example.test/recibo.jpg"],
          },
        ),
        message(
          inProgress,
          SUPPORT,
          "Estamos a confirmar com o banco.",
          "2026-12-24T08:40:00.000Z",
        ),
      ],
    }),
    conversation({
      ...MOCK_SUPPORT.closedConversation,
      origin: "DRIVER",
      driverId: "driver-bruno",
      topic: "DOCUMENTS",
      priority: "NORMAL",
      status: "CLOSED",
      assignedAdminId: SERVICE_ADMIN.id,
      closedAt: "2026-12-23T16:00:00.000Z",
      lastMessageAt: "2026-12-23T16:00:00.000Z",
      createdAt: "2026-12-23T15:00:00.000Z",
      updatedAt: "2026-12-23T16:00:00.000Z",
      messages: [
        message(closed, BRUNO, "Como renovo a carta de condução?", "2026-12-23T15:00:00.000Z"),
        message(closed, SUPPORT, CLOSING_LINE, "2026-12-23T16:00:00.000Z"),
      ],
    }),
  ];
}

type MockDispute = {
  id: string;
  code: string;
  freightId: string;
  customerId: string;
  type: string;
  description: string;
  preferredResolution: string;
  status: string;
  freightStatusAtOpening: string;
  refundAvailable: boolean;
  isHighPriority: boolean;
  assignedAdminId: string | null;
  evidence: { id: string; photoUrl: string; createdAt: string }[];
  statusHistory: {
    fromStatus: string;
    toStatus: string;
    note: string | null;
    changedByAdminId: string;
    createdAt: string;
  }[];
  createdAt: string;
  inReviewAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
};

function dispute(
  fields: Pick<MockDispute, "id" | "code" | "type" | "status"> & Partial<MockDispute>,
): MockDispute {
  return {
    freightId: MOCK_FREIGHTS.inTransit.id,
    customerId: MOCK_IDS.customer,
    description: "A mercadoria chegou com a caixa rasgada.",
    preferredResolution: "PARTIAL_REFUND",
    freightStatusAtOpening: "delivered",
    refundAvailable: true,
    isHighPriority: false,
    assignedAdminId: null,
    evidence: [],
    statusHistory: [],
    createdAt: AT,
    inReviewAt: null,
    resolvedAt: null,
    resolutionNote: null,
    ...fields,
  };
}

function seedDisputes(): MockDispute[] {
  return [
    dispute({
      ...MOCK_SUPPORT.openDispute,
      type: "DAMAGED_GOODS",
      status: "OPEN",
      isHighPriority: true,
      createdAt: "2026-12-24T07:00:00.000Z",
      evidence: [
        {
          id: "evidence-1",
          photoUrl: "https://files.example.test/caixa.jpg",
          createdAt: "2026-12-24T07:00:00.000Z",
        },
      ],
    }),
    dispute({
      ...MOCK_SUPPORT.inReviewDispute,
      type: "LATE_DELIVERY",
      status: "IN_REVIEW",
      description: "A entrega chegou com três horas de atraso.",
      preferredResolution: "REPORT_ONLY",
      freightStatusAtOpening: "completed",
      refundAvailable: false,
      assignedAdminId: SERVICE_ADMIN.id,
      createdAt: "2026-12-23T12:00:00.000Z",
      inReviewAt: "2026-12-23T13:00:00.000Z",
      statusHistory: [
        {
          fromStatus: "OPEN",
          toStatus: "IN_REVIEW",
          note: null,
          changedByAdminId: SERVICE_ADMIN.id,
          createdAt: "2026-12-23T13:00:00.000Z",
        },
      ],
    }),
    dispute({
      ...MOCK_SUPPORT.resolvedDispute,
      type: "OVERCHARGE",
      status: "RESOLVED",
      description: "O valor cobrado não corresponde ao orçamento.",
      preferredResolution: "FULL_REFUND",
      freightId: MOCK_FREIGHTS.searching.id,
      freightStatusAtOpening: "completed",
      assignedAdminId: SERVICE_ADMIN.id,
      createdAt: "2026-12-22T09:00:00.000Z",
      resolvedAt: "2026-12-22T11:00:00.000Z",
      resolutionNote: "Diferença devolvida à carteira.",
      statusHistory: [
        {
          fromStatus: "OPEN",
          toStatus: "RESOLVED",
          note: "Diferença devolvida à carteira.",
          changedByAdminId: SERVICE_ADMIN.id,
          createdAt: "2026-12-22T11:00:00.000Z",
        },
      ],
    }),
  ];
}

type MockIncident = {
  id: string;
  code: string;
  freightId: string;
  driverId: string;
  type: string;
  severity: string;
  description: string;
  latitude: number;
  longitude: number;
  status: string;
  freightStatusAtOpening: string;
  isEmergency: boolean;
  photos: { id: string; photoUrl: string; createdAt: string }[];
  assignedAdminId: string | null;
  resolutionSummary: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

function incident(
  fields: Pick<MockIncident, "id" | "code" | "type" | "severity" | "status"> &
    Partial<MockIncident>,
): MockIncident {
  return {
    freightId: MOCK_FREIGHTS.inTransit.id,
    driverId: "driver-bruno",
    description: "Ocorrência na viagem.",
    latitude: -8.8383,
    longitude: 13.2344,
    freightStatusAtOpening: "in_transit",
    isEmergency: false,
    photos: [],
    assignedAdminId: null,
    resolutionSummary: null,
    resolvedAt: null,
    createdAt: AT,
    updatedAt: AT,
    ...fields,
  };
}

function seedIncidents(): MockIncident[] {
  return [
    incident({
      ...MOCK_SUPPORT.emergencyIncident,
      type: "ACCIDENT",
      severity: "HIGH",
      status: "OPEN",
      isEmergency: true,
      description: "Colisão ligeira na Avenida 21 de Janeiro.",
      createdAt: "2026-12-24T10:10:00.000Z",
      updatedAt: "2026-12-24T10:10:00.000Z",
      photos: [
        {
          id: "incident-photo-1",
          photoUrl: "https://files.example.test/colisao.jpg",
          createdAt: "2026-12-24T10:10:00.000Z",
        },
      ],
    }),
    incident({
      ...MOCK_SUPPORT.inProgressIncident,
      type: "DAMAGED_GOODS",
      severity: "MEDIUM",
      status: "IN_PROGRESS",
      description: "Uma caixa caiu durante a recolha.",
      freightStatusAtOpening: "picked_up",
      assignedAdminId: SERVICE_ADMIN.id,
      createdAt: "2026-12-24T09:00:00.000Z",
      updatedAt: "2026-12-24T09:20:00.000Z",
    }),
    incident({
      ...MOCK_SUPPORT.resolvedIncident,
      type: "BLOCKED_ROAD",
      severity: "LOW",
      status: "RESOLVED",
      freightId: MOCK_FREIGHTS.searching.id,
      description: "Estrada cortada por obras.",
      assignedAdminId: SERVICE_ADMIN.id,
      resolutionSummary: "Rota alternativa indicada ao motorista.",
      resolvedAt: "2026-12-23T11:00:00.000Z",
      createdAt: "2026-12-23T10:00:00.000Z",
      updatedAt: "2026-12-23T11:00:00.000Z",
    }),
  ];
}

function createState() {
  return {
    nextCode: 104,
    conversations: seedConversations(),
    disputes: seedDisputes(),
    incidents: seedIncidents(),
  };
}

let state = createState();

/** Sources the console's hub opened: the fake's side of the `/support` WebSocket. */
const sinks = new Set<SupportEventSink>();

export function resetSupportBackend(): void {
  state = createState();
}

/**
 * The console's hub reads from here instead of the admin API's WebSocket (API_MOCKING=enabled):
 * the link goes live on the next tick, as a handshake would.
 */
export function createMockSupportSource(sink: SupportEventSink): SupportEventSource {
  sinks.add(sink);
  const timer = setTimeout(() => sink.status("live"), 0);
  return {
    close() {
      clearTimeout(timer);
      sinks.delete(sink);
    },
  };
}

function publish(event: SupportLiveEvent): void {
  for (const sink of [...sinks]) sink.event(event);
}

function now(): string {
  return new Date().toISOString();
}

function summary(item: MockConversation) {
  const { messages, ...fields } = item;
  const last = messages.at(-1);
  let lastMessagePreview: string | null = null;
  if (last?.text) lastMessagePreview = last.text;
  else if (last && last.photoUrls.length > 0) lastMessagePreview = "Enviou fotografia(s).";
  else if (last?.location) lastMessagePreview = "Partilhou a localização atual.";
  return {
    ...fields,
    originLabel: ORIGIN_LABELS[item.origin] ?? item.origin,
    topicLabel: TOPIC_LABELS[item.topic] ?? item.topic,
    priorityLabel: PRIORITY_LABELS[item.priority] ?? item.priority,
    statusLabel: STATUS_LABELS[item.status] ?? item.status,
    messagesCount: messages.length,
    lastMessagePreview,
  };
}

function detail(item: MockConversation): SupportConversationDetail {
  return { ...summary(item), messages: item.messages };
}

function seeded<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error(`No seeded item ${id}`);
  return item;
}

/** A conversation the fake starts with, as `GET admin/support/conversations/:id` sends it. */
export function mockSupportConversationPayload(id: string): SupportConversationDetail {
  return detail(seeded(seedConversations(), id));
}

/** A ticket the fake starts with, as `GET admin/disputes/:id` sends it. */
export function mockDisputePayload(id: string): MockDispute {
  return seeded(seedDisputes(), id);
}

/** An incident the fake starts with, as `GET admin/incidents/:id` sends it. */
export function mockIncidentPayload(id: string): MockIncident {
  return seeded(seedIncidents(), id);
}

/** High priority first, then the longest waiting: the order of the backend's queue. */
function queueOrder(a: MockConversation, b: MockConversation): number {
  if (a.priority !== b.priority) return a.priority === "HIGH" ? -1 : 1;
  return a.lastMessageAt.localeCompare(b.lastMessageAt);
}

function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, totalPages: Math.ceil(total / limit) };
}

function validationError(field: string, detailText: string) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: [{ field, message: detailText }],
    },
    { status: 400, headers: { "Content-Type": "application/problem+json" } },
  );
}

const conversationNotFound = () =>
  problem(404, "SUPPORT_CONVERSATION_NOT_FOUND", "Conversa de suporte não encontrada.");

const emptyMessage = () =>
  problem(
    422,
    "INVALID_SUPPORT_MESSAGE",
    "A mensagem deve conter texto, pelo menos uma fotografia ou a localização atual.",
  );

function publishMessage(item: MockConversation, sent: SupportMessage): void {
  publish({
    type: "message",
    payload: {
      conversationId: item.id,
      conversationCode: item.code,
      freightId: item.freightId,
      recipientUserId: item.requesterUserId,
      message: sent,
    },
  });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function unauthorizedDriver() {
  return problem(401, "UNAUTHORIZED", "Sessão inválida ou expirada.");
}

const supportHandlers = [
  http.get(`${ADMIN}/support/conversations`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 20), 100);
    const items = state.conversations
      .filter((item) => !status || item.status === status)
      .sort(queueOrder);
    return HttpResponse.json({
      message: "Fila de suporte obtida com sucesso.",
      data: items.slice((page - 1) * limit, page * limit).map(summary),
      meta: pageMeta(items.length, page, limit),
    });
  }),

  http.get(`${ADMIN}/support/conversations/:id`, ({ params }) => {
    const item = state.conversations.find((entry) => entry.id === params.id);
    if (!item) return conversationNotFound();
    return envelope(detail(item), "Conversa de suporte obtida com sucesso.");
  }),

  http.post(`${ADMIN}/support/conversations/:id/messages`, async ({ request, params }) => {
    const item = state.conversations.find((entry) => entry.id === params.id);
    if (!item) return conversationNotFound();
    const body = await readJson(request);
    const close = body.closeConversation === true;
    const photoUrls = Array.isArray(body.photoUrls) ? body.photoUrls.map(String) : [];
    const typed = text(body.message);
    if (!typed && photoUrls.length === 0 && !close) return emptyMessage();

    const at = now();
    const sent = message(item.id, SUPPORT, typed || (photoUrls.length ? null : CLOSING_LINE), at, {
      photoUrls,
    });
    item.messages.push(sent);
    item.assignedAdminId ??= SERVICE_ADMIN.id;
    item.status = close ? "CLOSED" : "IN_PROGRESS";
    item.closedAt = close ? at : null;
    item.lastMessageAt = at;
    item.updatedAt = at;
    publishMessage(item, sent);
    return HttpResponse.json(
      { message: "Resposta enviada com sucesso.", data: sent },
      { status: 201 },
    );
  }),

  http.get(`${V1}/driver/support/conversations`, ({ request }) => {
    const driver = requestPersona(request, "DRIVER");
    if (!driver) return unauthorizedDriver();
    const limit = Number(new URL(request.url).searchParams.get("limit") ?? 20);
    const items = state.conversations
      .filter((item) => item.requesterUserId === driver.userId)
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
    return HttpResponse.json({
      message: "Conversas de suporte obtidas com sucesso.",
      data: items.slice(0, limit).map(summary),
      meta: pageMeta(items.length, 1, limit),
    });
  }),

  http.post(`${V1}/driver/support/conversations`, async ({ request }) => {
    const driver = requestPersona(request, "DRIVER");
    if (!driver) return unauthorizedDriver();
    const body = await readJson(request);
    const typed = text(body.message);
    if (!typed) return emptyMessage();

    const at = now();
    const id = crypto.randomUUID();
    const code = `SUP-2026-${String(state.nextCode++).padStart(6, "0")}`;
    const topic = typeof body.topic === "string" ? body.topic : "OTHER";
    const created = conversation({
      id,
      code,
      origin: "DRIVER",
      requesterUserId: driver.userId,
      driverId: `driver-${driver.userId}`,
      topic,
      priority: "NORMAL",
      status: "OPEN",
      lastMessageAt: at,
      createdAt: at,
      updatedAt: at,
      messages: [message(id, { role: "DRIVER", ...driver }, typed, at)],
    });
    state.conversations.push(created);
    publish({ type: "queue_new", conversation: summary(created) });
    return HttpResponse.json(
      {
        message: "Conversa de suporte aberta com sucesso. A nossa equipa irá responder em breve.",
        data: detail(created),
      },
      { status: 201 },
    );
  }),

  http.get(`${V1}/driver/support/conversations/:id`, ({ request, params }) => {
    const driver = requestPersona(request, "DRIVER");
    if (!driver) return unauthorizedDriver();
    const item = state.conversations.find(
      (entry) => entry.id === params.id && entry.requesterUserId === driver.userId,
    );
    if (!item) return conversationNotFound();
    return envelope(detail(item), "Conversa de suporte obtida com sucesso.");
  }),

  http.post(`${V1}/driver/support/conversations/:id/messages`, async ({ request, params }) => {
    const driver = requestPersona(request, "DRIVER");
    if (!driver) return unauthorizedDriver();
    const item = state.conversations.find(
      (entry) => entry.id === params.id && entry.requesterUserId === driver.userId,
    );
    if (!item) return conversationNotFound();
    const typed = text((await readJson(request)).message);
    if (!typed) return emptyMessage();

    const at = now();
    const sent = message(item.id, { role: "DRIVER", ...driver }, typed, at);
    item.messages.push(sent);
    // A message on a closed conversation opens it again
    if (item.status === "CLOSED") {
      item.status = "OPEN";
      item.closedAt = null;
    }
    item.lastMessageAt = at;
    item.updatedAt = at;
    publishMessage(item, sent);
    return HttpResponse.json(
      { message: "Mensagem enviada ao suporte.", data: sent },
      { status: 201 },
    );
  }),
];

const disputeNotFound = () => problem(404, "DISPUTE_NOT_FOUND", "Disputa não encontrada.");

const disputeHandlers = [
  http.get(`${ADMIN}/disputes`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 20), 50);
    const items = state.disputes
      .filter((item) => !status || item.status === status)
      .sort((a, b) =>
        a.isHighPriority !== b.isHighPriority
          ? Number(b.isHighPriority) - Number(a.isHighPriority)
          : a.createdAt.localeCompare(b.createdAt),
      );
    return envelope(
      {
        disputes: items.slice((page - 1) * limit, page * limit),
        ...pageMeta(items.length, page, limit),
      },
      "Disputas obtidas com sucesso.",
    );
  }),

  http.get(`${ADMIN}/disputes/:id`, ({ params }) => {
    const item = state.disputes.find((entry) => entry.id === params.id);
    if (!item) return disputeNotFound();
    return envelope(item, "Disputa obtida com sucesso.");
  }),

  http.patch(`${ADMIN}/disputes/:id/status`, async ({ request, params }) => {
    const item = state.disputes.find((entry) => entry.id === params.id);
    if (!item) return disputeNotFound();
    const body = await readJson(request);
    const status = body.status;
    const note = text(body.note) || null;
    if (status !== "IN_REVIEW" && status !== "RESOLVED") {
      return validationError("status", "Estado inválido. Use IN_REVIEW ou RESOLVED.");
    }
    if (status === "RESOLVED" && !note) {
      return validationError("note", "Indique a decisão tomada para resolver o ticket.");
    }
    if (!DISPUTE_TRANSITIONS[item.status]?.includes(status)) {
      const from = DISPUTE_STATUS_LABELS[item.status] ?? item.status;
      const to = DISPUTE_STATUS_LABELS[status];
      return problem(
        409,
        "INVALID_DISPUTE_STATUS_TRANSITION",
        item.status === status
          ? `O ticket já está "${to}".`
          : `Não é possível passar o ticket de "${from}" para "${to}".`,
      );
    }

    const at = now();
    item.statusHistory.push({
      fromStatus: item.status,
      toStatus: status,
      note,
      changedByAdminId: SERVICE_ADMIN.id,
      createdAt: at,
    });
    item.status = status;
    item.assignedAdminId = SERVICE_ADMIN.id;
    if (status === "IN_REVIEW") {
      item.inReviewAt = at;
    } else {
      item.resolvedAt = at;
      item.resolutionNote = note;
    }
    return envelope(
      {
        dispute: item,
        customerNotified: true,
        freightCompleted: status === "RESOLVED" && item.freightStatusAtOpening === "delivered",
      },
      status === "RESOLVED"
        ? `Disputa ${item.code} resolvida.`
        : `Disputa ${item.code} em análise.`,
    );
  }),
];

const incidentHandlers = [
  // These routes answer without `data`: the backend's interceptor wraps the whole object
  http.get(`${ADMIN}/incidents`, ({ request }) => {
    const query = new URL(request.url).searchParams;
    const status = query.get("status");
    const severity = query.get("severity");
    const freightId = query.get("freightId");
    const emergency = query.get("isEmergency");
    const incidents = state.incidents
      .filter((item) => !status || item.status === status)
      .filter((item) => !severity || item.severity === severity)
      .filter((item) => !freightId || item.freightId === freightId)
      .filter((item) => emergency === null || String(item.isEmergency) === emergency)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return envelope({ message: "Incidentes obtidos com sucesso.", incidents });
  }),

  http.get(`${ADMIN}/incidents/:id`, ({ params }) => {
    const found = state.incidents.find((entry) => entry.id === params.id);
    if (!found) return problem(404, "INCIDENT_NOT_FOUND", "Incidente não encontrado.");
    return envelope({ message: "Incidente obtido com sucesso.", incident: found });
  }),
];

export const supportBackendHandlers = [...supportHandlers, ...disputeHandlers, ...incidentHandlers];
