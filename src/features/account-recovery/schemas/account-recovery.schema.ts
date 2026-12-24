import { z } from "zod";

/** Mirrors the backend schema of `POST admin/customers/:customerId/account-recovery`. */
export const releaseRecoveryFormSchema = z.object({
  newPhone: z.string().min(9, "Indica o número novo do cliente (pelo menos 9 dígitos)."),
  identityDocumentNumber: z
    .string()
    .min(5, "Número do documento inválido.")
    .max(30, "Número do documento inválido."),
  verificationNote: z
    .string()
    .min(10, "Descreve como a identidade foi confirmada (pelo menos 10 caracteres).")
    .max(1000, "A nota não pode ter mais de 1000 caracteres."),
});

export const releasedRecoverySchema = z.object({
  recoveryId: z.string(),
  customerId: z.string(),
  /** Normalized by the backend (+244…). */
  newPhone: z.string(),
  expiresAt: z.string(),
  /** The ID card matches the approved KYC; `false` when the customer had no KYC. */
  kycMatched: z.boolean(),
});
