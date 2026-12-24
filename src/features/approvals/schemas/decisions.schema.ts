import { z } from "zod";

// What the console sends (forms) and the part of each decision's answer it reads.

export const decisionSchema = z.enum(["APPROVE", "REJECT"]);
export type Decision = z.infer<typeof decisionSchema>;

interface ReviewFormRules {
  /** Shortest reason the backend accepts for a rejection. */
  reasonMinLength: number;
  reasonMaxLength?: number;
}

/**
 * Approve or reject, with the rejection reason the backend demands. The rules mirror each route's
 * own schema, so the team sees the error in the form instead of a 422.
 */
export function reviewFormSchema({ reasonMinLength, reasonMaxLength = 500 }: ReviewFormRules) {
  const message =
    reasonMinLength > 1
      ? `Indica o motivo da recusa (pelo menos ${reasonMinLength} caracteres).`
      : "Indica o motivo da recusa.";
  return z
    .object({
      decision: decisionSchema,
      reason: z
        .string()
        .max(reasonMaxLength, `O motivo não pode ter mais de ${reasonMaxLength} caracteres.`)
        .optional(),
    })
    .refine(
      (form) => form.decision === "APPROVE" || (form.reason?.length ?? 0) >= reasonMinLength,
      {
        message,
        path: ["reason"],
      },
    );
}

/** Driver KYC: approving a duplicate ID card needs a written justification (UC-MOT-27). */
export const driverKycFormSchema = z
  .object({
    decision: z.enum(["APPROVE", "APPROVE_DUPLICATE", "REJECT"]),
    reason: z.string().max(500, "O motivo não pode ter mais de 500 caracteres.").optional(),
    justification: z
      .string()
      .max(1000, "A justificação não pode ter mais de 1000 caracteres.")
      .optional(),
  })
  .refine((form) => form.decision !== "REJECT" || !!form.reason, {
    message: "Indica o motivo da recusa.",
    path: ["reason"],
  })
  .refine((form) => form.decision !== "APPROVE_DUPLICATE" || !!form.justification, {
    message: "Justifica a aprovação do BI repetido.",
    path: ["justification"],
  });

export const customerKycReviewResultSchema = z.object({
  kyc: z.object({ stage: z.string() }),
  wallet: z.object({ status: z.string() }).nullable(),
});

export const vehicleReviewResultSchema = z.object({ id: z.string(), verified: z.boolean() });

export const companyReviewResultSchema = z.object({
  companyId: z.string(),
  status: z.enum(["APPROVED", "REJECTED"]),
});

export const driverKycResultSchema = z.object({
  userId: z.string(),
  isVerified: z.boolean(),
  status: z.string(),
});
