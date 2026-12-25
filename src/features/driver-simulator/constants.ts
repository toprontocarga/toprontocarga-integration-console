import type { TripStepId } from "./types";

/** Offers are polled at the plan's 5 s. */
export const OFFERS_POLL_MS = 5000;

/** One GPS point every 3 s while a leg is replayed (the plan asks for 3 to 5 s). */
export const GPS_INTERVAL_MS = 3000;

/** "Duração do trajeto": the speed control of the GPS replay. */
export const LEG_DURATION_OPTIONS = [
  { value: "15", label: "15 s (rápido)" },
  { value: "30", label: "30 s" },
  { value: "60", label: "1 min" },
  { value: "120", label: "2 min" },
  { value: "300", label: "5 min (realista)" },
] as const;

export const DEFAULT_LEG_SECONDS = 30;

/** A phone with good reception, as the bot sends it. */
export const GPS_ACCURACY_M = 5;

/** Freights the persona is still driving: no new offer until it ends. */
export const IN_SERVICE_STATUSES: readonly string[] = [
  "driver_assigned",
  "en_route_to_pickup",
  "picked_up",
  "in_transit",
  "near_destination",
];

/** Statuses after the delivery: the trip panel offers the rating. */
export const DELIVERED_STATUSES: readonly string[] = ["delivered", "completed"];

export const TRIP_STEP_LABELS: Readonly<Record<TripStepId, string>> = {
  "go-to-pickup": "Ir para a recolha",
  arrival: "Registar a chegada",
  "pickup-proof": "Prova de recolha",
  "start-trip": "Iniciar viagem",
  delivery: "Entregar com código",
};

export const TRIP_STEP_ORDER: readonly TripStepId[] = [
  "go-to-pickup",
  "arrival",
  "pickup-proof",
  "start-trip",
  "delivery",
];

/** 1x1 PNG: the test photo of the pickup and delivery proofs (the bot sends the same). */
export const PLACEHOLDER_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export const BOT_STATUS_LABELS: Readonly<Record<string, string>> = {
  RUNNING: "A conduzir",
  DELIVERED: "Entregue",
  FAILED: "Falhou",
  STOPPED: "Parado",
  EXPIRED: "Sem oferta",
};

export const BOT_PHASE_LABELS: Readonly<Record<string, string>> = {
  WAITING_OFFER: "À espera de oferta",
  ACCEPT: "Aceitar o frete",
  GO_TO_PICKUP: "Ir para a recolha",
  DRIVE_TO_PICKUP: "A caminho da recolha",
  ARRIVAL: "Chegada",
  PICKUP_PROOF: "Prova de recolha",
  START_TRIP: "Iniciar viagem",
  DRIVE_TO_DROPOFF: "A caminho da entrega",
  DELIVERY: "Entrega",
  DONE: "Concluída",
};

export const BOT_LIST_LIMIT = 10;

/**
 * Topics the driver app offers (UC-MOT-34), for the driver simulator. A safety situation is not
 * here: the app sends it to "Relatar incidente" (UC-MOT-22).
 */
export const DRIVER_SUPPORT_TOPICS: readonly { id: string; label: string }[] = [
  { id: "ACTIVE_FREIGHT", label: "Frete em curso" },
  { id: "PAYMENTS_EARNINGS", label: "Pagamento / ganhos" },
  { id: "DOCUMENTS", label: "Documentos" },
  { id: "ACCOUNT", label: "Conta" },
  { id: "OTHER", label: "Outro" },
];

/** Longest message the driver API takes (`SUPPORT_MESSAGE_MAX_LENGTH` in the backend). */
export const DRIVER_SUPPORT_MESSAGE_MAX_LENGTH = 2000;
