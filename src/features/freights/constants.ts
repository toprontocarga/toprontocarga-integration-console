import type { BadgeVariant } from "@/components/ui/Badge";

/** Freights per list request (the backend caps it at 100). */
export const FREIGHT_LIST_LIMIT = 30;

/**
 * Freight statuses in the order of the journey (`FreightStatus` in the backend), with the labels
 * the backend writes in the chat for each change.
 */
export const FREIGHT_STATUSES = [
  { id: "scheduled", label: "Pedido agendado" },
  { id: "searching_driver", label: "Transportador procurado" },
  { id: "no_driver_available", label: "Sem motorista disponível" },
  { id: "driver_assigned", label: "Transportador atribuído" },
  { id: "en_route_to_pickup", label: "A caminho da recolha" },
  { id: "picked_up", label: "Carga recolhida" },
  { id: "in_transit", label: "Em transporte" },
  { id: "near_destination", label: "Próximo do destino" },
  { id: "delivered", label: "Carga entregue" },
  { id: "completed", label: "Serviço concluído" },
  { id: "cancelled", label: "Cancelado" },
] as const;

export const FREIGHT_STATUS_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  FREIGHT_STATUSES.map((status) => [status.id, status.label]),
);

/** Colour of a status: waiting, moving, done, or stopped. */
export const FREIGHT_STATUS_VARIANTS: Readonly<Record<string, BadgeVariant>> = {
  scheduled: "default",
  searching_driver: "warning",
  no_driver_available: "error",
  driver_assigned: "info",
  en_route_to_pickup: "info",
  picked_up: "info",
  in_transit: "info",
  near_destination: "info",
  delivered: "success",
  completed: "success",
  cancelled: "error",
};

export const SERVICE_LEVEL_LABELS: Readonly<Record<string, string>> = {
  instant: "Instantâneo",
  same_day: "No mesmo dia",
  express: "Expresso",
  regular: "Normal",
};

export const DELIVERY_OPTION_LABELS: Readonly<Record<string, string>> = {
  send_now: "Enviar agora",
  scheduled: "Agendado",
};

/** Movements of the freight's payment (`PaymentTransactionStatus`). */
export const PAYMENT_STATUS_LABELS: Readonly<Record<string, string>> = {
  hold: "Cativo",
  capture: "Cobrado",
  release: "Libertado",
  adjustment_hold: "Cativo de ajuste",
  failed: "Falhado",
  pending_regularization: "Por regularizar",
};

export const PAYMENT_METHOD_LABELS: Readonly<Record<string, string>> = {
  wallet: "Carteira",
  bank_account: "Conta bancária",
  card: "Cartão",
  paypay: "PayPay",
  multicaixa_express: "Multicaixa Express",
};

/** State of the delivery code (`DeliveryOtpStatus`). */
export const DELIVERY_CODE_STATUS_LABELS: Readonly<Record<string, string>> = {
  ACTIVE: "Ativo",
  USED: "Usado",
  LOCKED: "Bloqueado (tentativas esgotadas)",
};

/** Review of the proof of delivery (`PodStatus`). */
export const DELIVERY_PROOF_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING_REVIEW: "Por rever",
  APPROVED: "Aprovada",
  REJECTED: "Recusada",
};

/** Who wrote a chat message (`ChatSenderRole`). */
export const CHAT_SENDER_LABELS: Readonly<Record<string, string>> = {
  customer: "Cliente",
  driver: "Motorista",
  company_member: "Empresa",
};

/** How often the simulators check whether the freight moved (the plan's 5 s). */
export const FREIGHT_STATUS_POLL_MS = 5000;
