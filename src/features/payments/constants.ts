/**
 * What each simulation outcome means for the team. The backend answers 200 even when nothing
 * changed (`ALREADY_PROCESSED`, `NOT_FOUND`): those are shown as errors.
 */
export interface OutcomeMeaning {
  changed: boolean;
  message: string;
}

export const DEPOSIT_OUTCOMES: Readonly<Record<string, OutcomeMeaning>> = {
  CONFIRMED: {
    changed: true,
    message: "Carregamento confirmado: o saldo da carteira foi creditado.",
  },
  FAILED: { changed: true, message: "Carregamento marcado como falhado." },
  REVIEW_REQUIRED: {
    changed: true,
    message:
      "Pagamento registado, mas ficou em revisão sem crédito: a carteira não está ativa ou o saldo passaria o máximo.",
  },
  ALREADY_PROCESSED: {
    changed: false,
    message: "Este carregamento já tinha sido processado; nada mudou.",
  },
};

export const PAYOUT_OUTCOMES: Readonly<Record<string, OutcomeMeaning>> = {
  COMPLETED: { changed: true, message: "Transferência concluída: o levantamento terminou." },
  FAILED: {
    changed: true,
    message: "Transferência falhada: o valor e a taxa voltaram à carteira.",
  },
  REVIEW_REQUIRED: {
    changed: true,
    message: "A transferência já estava concluída; o levantamento ficou em revisão.",
  },
  ALREADY_PROCESSED: {
    changed: false,
    message:
      "Só se simula a transferência de levantamentos em processamento (já aprovados); nada mudou.",
  },
  NOT_FOUND: { changed: false, message: "Não existe nenhum levantamento com esse ID." },
};

export function outcomeMeaning(
  outcomes: Readonly<Record<string, OutcomeMeaning>>,
  outcome: string,
): OutcomeMeaning {
  return (
    outcomes[outcome] ?? { changed: true, message: `Simulação enviada (resultado: ${outcome}).` }
  );
}

export const WALLET_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: "Por ativar",
  ACTIVE: "Ativa",
  BLOCKED: "Bloqueada",
  CLOSED: "Fechada",
};

export const DEPOSIT_STATUS_LABELS: Readonly<Record<string, string>> = {
  REQUESTED: "Pedido",
  PENDING: "À espera de pagamento",
  CONFIRMED: "Confirmado",
  FAILED: "Falhado",
  EXPIRED: "Expirado",
  REVIEW_REQUIRED: "Em revisão",
};

export const WITHDRAWAL_STATUS_LABELS: Readonly<Record<string, string>> = {
  AWAITING_OTP: "À espera do código",
  PENDING_APPROVAL: "À espera de aprovação",
  PROCESSING: "Em processamento",
  COMPLETED: "Concluído",
  FAILED: "Falhado",
  CANCELLED: "Cancelado",
  REVIEW_REQUIRED: "Em revisão",
};

/** Deposits the simulation can still change, per outcome (see the backend deposit repository). */
export const CONFIRMABLE_DEPOSIT_STATUSES: readonly string[] = ["PENDING", "EXPIRED", "FAILED"];
export const FAILABLE_DEPOSIT_STATUSES: readonly string[] = ["PENDING"];
/** Only withdrawals in PROCESSING (approved, or auto-approved after the OTP) can be simulated. */
export const SIMULATABLE_WITHDRAWAL_STATUS = "PROCESSING";
