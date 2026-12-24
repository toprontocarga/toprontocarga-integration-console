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
import { reviewFormSchema, vehicleReviewResultSchema } from "../schemas/decisions.schema";

const formSchema = reviewFormSchema({ reasonMinLength: 1 });

export type VehicleReviewResult = z.infer<typeof vehicleReviewResultSchema>;

/**
 * `POST admin/drivers/vehicles/:id/verification` (UC-ADM-07). A rejected vehicle stays "por
 * verificar", so it remains in the queue until the driver fixes it and it is approved.
 */
export async function reviewVehicle(
  vehicleId: string,
  _previous: ActionState<VehicleReviewResult>,
  formData: FormData,
): Promise<ActionResult<VehicleReviewResult>> {
  const id = resourceIdSchema.safeParse(vehicleId);
  if (!id.success) return validationFailure(id.error);
  const form = formSchema.safeParse({
    decision: formData.get("decision"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  const approve = form.data.decision === "APPROVE";
  try {
    const { data } = await adminRequest({
      path: `admin/drivers/vehicles/${encodeURIComponent(id.data)}/verification`,
      method: "POST",
      body: approve
        ? { decision: "APPROVE" }
        : { decision: "REJECT", rejectionReason: form.data.reason },
      schema: vehicleReviewResultSchema,
    });
    revalidatePath(ROUTES.approvals);
    return {
      data,
      message: approve
        ? "Veículo verificado: já pode ser usado em fretes."
        : "Verificação recusada: o veículo continua por verificar.",
    };
  } catch (error) {
    return actionFailure(error, { action: "reviewVehicle", vehicleId: id.data });
  }
}
