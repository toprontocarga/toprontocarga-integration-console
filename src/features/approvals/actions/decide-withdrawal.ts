"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { adminRequest } from "@/lib/api/admin-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { reviewFormSchema } from "../schemas/decisions.schema";
import { withdrawalSchema } from "../schemas/queues.schema";
import type { Withdrawal } from "../types";

// Mirrors the backend: a refusal needs 5 to 500 characters
const formSchema = reviewFormSchema({ reasonMinLength: 5 });

function approvalMessage(withdrawal: Withdrawal): string {
  if (withdrawal.status === "FAILED") {
    const reason = withdrawal.failureReason ? `: ${withdrawal.failureReason}` : ".";
    return `Levantamento aprovado, mas o fornecedor recusou a transferência${reason}`;
  }
  return "Levantamento aprovado: a transferência está em processamento. Simula o resultado em Pagamentos.";
}

/**
 * `POST admin/payments/withdrawals/:id/approve` or `/reject` (UC-CLI-22 2c). Approving debits the
 * held amount and sends the transfer; refusing frees it again.
 */
export async function decideWithdrawal(
  withdrawalId: string,
  _previous: ActionState<Withdrawal>,
  formData: FormData,
): Promise<ActionResult<Withdrawal>> {
  const id = resourceIdSchema.safeParse(withdrawalId);
  if (!id.success) return validationFailure(id.error);
  const form = formSchema.safeParse({
    decision: formData.get("decision"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  const approve = form.data.decision === "APPROVE";
  const base = `admin/payments/withdrawals/${encodeURIComponent(id.data)}`;
  try {
    const { data } = approve
      ? await adminRequest({ path: `${base}/approve`, method: "POST", schema: withdrawalSchema })
      : await adminRequest({
          path: `${base}/reject`,
          method: "POST",
          body: { reason: form.data.reason },
          schema: withdrawalSchema,
        });
    revalidatePath(ROUTES.approvals);
    revalidatePath(ROUTES.payments);
    return {
      data,
      message: approve
        ? approvalMessage(data)
        : "Levantamento recusado: o valor voltou a ficar disponível na carteira.",
    };
  } catch (error) {
    return actionFailure(error, { action: "decideWithdrawal", withdrawalId: id.data });
  }
}
