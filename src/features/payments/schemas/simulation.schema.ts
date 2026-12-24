import { z } from "zod";

// Mirror the backend schemas of the two simulation routes (only with PAYMENT_SIMULATION_ENABLED).

const reasonSchema = z
  .string()
  .max(200, "O motivo não pode ter mais de 200 caracteres.")
  .optional();

export const depositSimulationFormSchema = z.object({
  reference: z.string().min(1, "Indica a referência do carregamento."),
  outcome: z.enum(["CONFIRMED", "FAILED"]),
  reason: reasonSchema,
});

export const payoutSimulationFormSchema = z.object({
  withdrawalId: z.string().min(1, "Indica o ID do levantamento."),
  outcome: z.enum(["COMPLETED", "FAILED"]),
  reason: reasonSchema,
});

/** `POST admin/payments/deposits/simulate`. */
export const depositSimulationResultSchema = z.object({
  reference: z.string(),
  outcome: z.string(),
});

/** `POST admin/payments/withdrawals/simulate`: an unknown id is a 200 with `NOT_FOUND`. */
export const payoutSimulationResultSchema = z.object({
  withdrawalId: z.string(),
  outcome: z.string(),
});
