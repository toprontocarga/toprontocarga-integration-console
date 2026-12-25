import type { DevUserRole } from "./types";

export const ROLE_LABELS: Record<DevUserRole, string> = {
  CUSTOMER: "Cliente",
  DRIVER: "Motorista",
  COMPANY_MEMBER: "Membro de empresa",
};

/** Status of an identity verification (`VerificationStatus` in the backend). */
export const VERIFICATION_STATUS_LABELS: Readonly<Record<string, string>> = {
  IN_REVIEW: "Em revisão",
  APPROVED: "Aprovada",
  REJECTED: "Recusada",
  EXPIRED: "Expirada",
};

/** Status of a wallet (`WalletStatus`), already uppercased by the schema. */
export const WALLET_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: "Por ativar",
  ACTIVE: "Ativa",
  BLOCKED: "Bloqueada",
  CLOSED: "Fechada",
};

/** Status of a driver (`DriverStatus`). */
export const DRIVER_STATUS_LABELS: Readonly<Record<string, string>> = {
  AVAILABLE: "Online, disponível",
  ON_DELIVERY: "Em entrega",
  OFFLINE: "Offline",
};

/** Permission of a company member (`CompanyPermissionLevel`). */
export const COMPANY_PERMISSION_LABELS: Readonly<Record<string, string>> = {
  OWNER: "Dono",
  ADMIN: "Administrador",
  OPERATOR: "Operador",
  VIEWER: "Consulta",
};

/** Status of a company member (`CompanyMemberStatus`). */
export const COMPANY_MEMBER_STATUS_LABELS: Readonly<Record<string, string>> = {
  INVITED: "Convidado",
  ACTIVE: "Ativo",
  REMOVED: "Removido",
};

/** Status of a company document (`DocumentStatus`). */
export const COMPANY_DOCUMENT_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: "Por rever",
  APPROVED: "Aprovado",
  REJECTED: "Recusado",
};
