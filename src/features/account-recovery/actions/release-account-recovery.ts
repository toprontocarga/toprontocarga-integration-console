"use server";

import type { z } from "zod";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { adminRequest } from "@/lib/api/admin-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import {
  releasedRecoverySchema,
  releaseRecoveryFormSchema,
} from "../schemas/account-recovery.schema";

export type ReleasedRecovery = z.infer<typeof releasedRecoverySchema>;

/**
 * `POST admin/customers/:customerId/account-recovery` (support): the admin confirms who the
 * customer is and releases a code to the new number. Any earlier pending recovery is cancelled
 * and every session of the customer ends.
 */
export async function releaseAccountRecovery(
  customerId: string,
  _previous: ActionState<ReleasedRecovery>,
  formData: FormData,
): Promise<ActionResult<ReleasedRecovery>> {
  const id = resourceIdSchema.safeParse(customerId);
  if (!id.success) return validationFailure(id.error);
  const form = releaseRecoveryFormSchema.safeParse({
    newPhone: optionalText(formData, "newPhone") ?? "",
    identityDocumentNumber: optionalText(formData, "identityDocumentNumber") ?? "",
    verificationNote: optionalText(formData, "verificationNote") ?? "",
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data } = await adminRequest({
      path: `admin/customers/${encodeURIComponent(id.data)}/account-recovery`,
      method: "POST",
      body: form.data,
      schema: releasedRecoverySchema,
    });
    return { data, message: `Recuperação iniciada: código enviado por SMS para ${data.newPhone}.` };
  } catch (error) {
    return actionFailure(error, { action: "releaseAccountRecovery", customerId: id.data });
  }
}
