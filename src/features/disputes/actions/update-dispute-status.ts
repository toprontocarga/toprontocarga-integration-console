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
import { disputeStatusFormSchema, disputeStatusResultSchema } from "../schemas/dispute.schema";
import { disputeHref } from "../utils";

/** What the toast adds when the backend could not tell the customer or finish the freight. */
function sideEffectsNote(result: { customerNotified: boolean; freightCompleted: boolean }) {
  const notes: string[] = [];
  if (!result.customerNotified) notes.push("O aviso ao cliente não foi enviado.");
  if (result.freightCompleted) notes.push("O frete passou a serviço concluído.");
  return notes.length > 0 ? ` ${notes.join(" ")}` : "";
}

/**
 * Moves a ticket to "Em análise" or "Resolvido" (`PATCH admin/disputes/:id/status`, UC-CLI-32).
 * The backend checks the transition, records who did it and tells the customer.
 */
export async function updateDisputeStatus(
  disputeId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const id = resourceIdSchema.safeParse(disputeId);
  if (!id.success) return validationFailure(id.error);
  const form = disputeStatusFormSchema.safeParse({
    status: optionalText(formData, "status"),
    note: optionalText(formData, "note"),
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data, message } = await adminRequest({
      path: `admin/disputes/${encodeURIComponent(id.data)}/status`,
      method: "PATCH",
      body: form.data,
      schema: disputeStatusResultSchema,
    });
    revalidatePath(disputeHref(id.data));
    revalidatePath(ROUTES.disputes);
    return { data: null, message: `${message || "Estado atualizado."}${sideEffectsNote(data)}` };
  } catch (error) {
    return actionFailure(
      error,
      { action: "updateDisputeStatus", disputeId: id.data },
      { fields: ["status", "note"] },
    );
  }
}
