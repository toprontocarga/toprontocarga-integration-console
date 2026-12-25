import { z } from "zod";
import { DISPUTE_NOTE_MAX_LENGTH, DISPUTE_STATUS_IDS } from "../constants";

// Shapes of `admin/disputes` (support's view of the tickets, UC-CLI-32 and UC-ADM-15). Enum
// values stay plain strings: an unknown one shows as it came instead of breaking the page.

export const disputeSchema = z.object({
  id: z.string(),
  /** DSP-AAAA-NNNNNN */
  code: z.string(),
  freightId: z.string(),
  customerId: z.string(),
  type: z.string(),
  description: z.string(),
  preferredResolution: z.string(),
  status: z.string(),
  freightStatusAtOpening: z.string(),
  /** `false` when the payment was already captured: no refund in phase 1. */
  refundAvailable: z.boolean(),
  isHighPriority: z.boolean(),
  assignedAdminId: z.string().nullable(),
  evidence: z.array(z.object({ id: z.string(), photoUrl: z.string(), createdAt: z.string() })),
  statusHistory: z.array(
    z.object({
      fromStatus: z.string(),
      toStatus: z.string(),
      note: z.string().nullable(),
      changedByAdminId: z.string(),
      createdAt: z.string(),
    }),
  ),
  createdAt: z.string(),
  inReviewAt: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  resolutionNote: z.string().nullable(),
});

export const disputeListSchema = z.object({
  disputes: z.array(disputeSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});

export const disputeStatusResultSchema = z.object({
  dispute: disputeSchema,
  /** `false` when the notice to the customer could not be sent (UC-CLI-30). */
  customerNotified: z.boolean(),
  /** UC-ADM-15 step 7: the freight moved to "Serviço concluído" with the resolution. */
  freightCompleted: z.boolean(),
});

export const disputeFilterSchema = z.object({
  status: z.enum(DISPUTE_STATUS_IDS).optional(),
});

/** UC-CLI-32: support moves the ticket to "Em análise" or "Resolvido" (with the decision). */
export const disputeStatusFormSchema = z
  .object({
    status: z.enum(["IN_REVIEW", "RESOLVED"], { error: "Escolhe o novo estado do ticket." }),
    note: z
      .string()
      .trim()
      .max(
        DISPUTE_NOTE_MAX_LENGTH,
        `A nota não pode ter mais de ${DISPUTE_NOTE_MAX_LENGTH} caracteres.`,
      )
      .optional(),
  })
  .refine((form) => form.status !== "RESOLVED" || Boolean(form.note), {
    message: "Indica a decisão tomada para resolver o ticket.",
    path: ["note"],
  });
