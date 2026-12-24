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
import { DEPOSIT_OUTCOMES, outcomeMeaning } from "../constants";
import {
  depositSimulationFormSchema,
  depositSimulationResultSchema,
} from "../schemas/simulation.schema";

export type DepositSimulationResult = z.infer<typeof depositSimulationResultSchema>;

/**
 * `POST admin/payments/deposits/simulate`: plays the payment provider confirming or failing a
 * wallet top-up, found by its payment reference (UC-CLI-21).
 */
export async function simulateDeposit(
  _previous: ActionState<DepositSimulationResult>,
  formData: FormData,
): Promise<ActionResult<DepositSimulationResult>> {
  const form = depositSimulationFormSchema.safeParse({
    reference: optionalText(formData, "reference") ?? "",
    outcome: formData.get("outcome"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data } = await adminRequest({
      path: "admin/payments/deposits/simulate",
      method: "POST",
      body: form.data,
      schema: depositSimulationResultSchema,
    });
    const meaning = outcomeMeaning(DEPOSIT_OUTCOMES, data.outcome);
    if (!meaning.changed) return { error: { general: [meaning.message] } };
    revalidatePath(ROUTES.payments);
    return { data, message: meaning.message };
  } catch (error) {
    return actionFailure(error, { action: "simulateDeposit", reference: form.data.reference });
  }
}
