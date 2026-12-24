"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { adminRequest } from "@/lib/api/admin-client";
import { outcomeMeaning, PAYOUT_OUTCOMES } from "../constants";
import {
  payoutSimulationFormSchema,
  payoutSimulationResultSchema,
} from "../schemas/simulation.schema";

export type PayoutSimulationResult = z.infer<typeof payoutSimulationResultSchema>;

/**
 * `POST admin/payments/withdrawals/simulate`: plays the provider finishing or failing the transfer
 * of a withdrawal in processing (UC-CLI-22).
 */
export async function simulatePayout(
  _previous: ActionState<PayoutSimulationResult>,
  formData: FormData,
): Promise<ActionResult<PayoutSimulationResult>> {
  const form = payoutSimulationFormSchema.safeParse({
    withdrawalId: optionalText(formData, "withdrawalId") ?? "",
    outcome: formData.get("outcome"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data } = await adminRequest({
      path: "admin/payments/withdrawals/simulate",
      method: "POST",
      body: form.data,
      schema: payoutSimulationResultSchema,
    });
    const meaning = outcomeMeaning(PAYOUT_OUTCOMES, data.outcome);
    if (!meaning.changed) return { error: { general: [meaning.message] } };
    revalidatePath(ROUTES.payments);
    return { data, message: meaning.message };
  } catch (error) {
    return actionFailure(error, { action: "simulatePayout", withdrawalId: form.data.withdrawalId });
  }
}
