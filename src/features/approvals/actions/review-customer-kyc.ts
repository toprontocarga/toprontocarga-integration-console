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
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { customerKycReviewResultSchema, reviewFormSchema } from "../schemas/decisions.schema";

// Mirrors the backend: a rejection needs 5 to 500 characters
const formSchema = reviewFormSchema({ reasonMinLength: 5 });

export type CustomerKycReviewResult = z.infer<typeof customerKycReviewResultSchema>;

/** `POST admin/customers/:userId/kyc/review` (UC-CLI-20 4b): approving opens the wallet. */
export async function reviewCustomerKyc(
  userId: string,
  _previous: ActionState<CustomerKycReviewResult>,
  formData: FormData,
): Promise<ActionResult<CustomerKycReviewResult>> {
  const id = resourceIdSchema.safeParse(userId);
  if (!id.success) return validationFailure(id.error);
  const form = formSchema.safeParse({
    decision: formData.get("decision"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  const approve = form.data.decision === "APPROVE";
  try {
    const { data } = await adminRequest({
      path: `admin/customers/${encodeURIComponent(id.data)}/kyc/review`,
      method: "POST",
      body: approve ? { decision: "approve" } : { decision: "reject", reason: form.data.reason },
      schema: customerKycReviewResultSchema,
    });
    revalidatePath(ROUTES.approvals);
    return {
      data,
      message: approve
        ? "KYC aprovado: a carteira do cliente está aberta."
        : "KYC recusado: o cliente vê o motivo e pode submeter de novo.",
    };
  } catch (error) {
    return actionFailure(error, { action: "reviewCustomerKyc", userId: id.data });
  }
}
