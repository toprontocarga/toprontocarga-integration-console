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
