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
import { driverKycFormSchema, driverKycResultSchema } from "../schemas/decisions.schema";

export type DriverKycResult = z.infer<typeof driverKycResultSchema>;

const MESSAGES = {
  APPROVE: "Motorista aprovado: a conta está verificada e a carteira aberta.",
  APPROVE_DUPLICATE: "Motorista aprovado com o BI repetido; a justificação ficou registada.",
  REJECT: "KYC do motorista recusado: o motorista vê o motivo na app.",
} as const;

/**
 * Driver KYC decision. The normal approval is `kyc/approve`, which checks the prerequisites (face
 * check approved, selfie, unique ID card). A duplicate ID card or a rejection goes through
 * `kyc/review`, the manual decision that records the admin and the justification.
 */
export async function reviewDriverKyc(
  driverUserId: string,
  _previous: ActionState<DriverKycResult>,
  formData: FormData,
): Promise<ActionResult<DriverKycResult>> {
  const id = resourceIdSchema.safeParse(driverUserId);
  if (!id.success) return validationFailure(id.error);
  const form = driverKycFormSchema.safeParse({
    decision: formData.get("decision"),
    reason: optionalText(formData, "reason"),
    justification: optionalText(formData, "justification"),
  });
  if (!form.success) return validationFailure(form.error);

  const base = `admin/drivers/${encodeURIComponent(id.data)}/kyc`;
  const { decision, reason, justification } = form.data;
  try {
    const { data } =
      decision === "APPROVE"
        ? await adminRequest({
            path: `${base}/approve`,
            method: "POST",
            schema: driverKycResultSchema,
          })
        : await adminRequest({
            path: `${base}/review`,
            method: "POST",
            body:
              decision === "REJECT"
                ? { decision: "REJECT", rejectionReason: reason }
                : { decision: "APPROVE", justification },
            schema: driverKycResultSchema,
          });
    revalidatePath(ROUTES.approvals);
    return { data, message: MESSAGES[decision] };
  } catch (error) {
    return actionFailure(error, { action: "reviewDriverKyc", driverUserId: id.data, decision });
  }
}
