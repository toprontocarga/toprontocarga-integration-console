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
import { commissionFormSchema, commissionRateSchema } from "../schemas/commission.schema";
import type { CommissionRate } from "../types";
import { percentToRate } from "../utils";

/**
 * `PATCH admin/payments/settings/commission-rate`: the platform's share of each freight, used when
 * the driver's earnings are worked out (UC-CLI-12 RN07, UC-MOT-14).
 */
export async function updateCommissionRate(
  _previous: ActionState<CommissionRate>,
  formData: FormData,
): Promise<ActionResult<CommissionRate>> {
  const form = commissionFormSchema.safeParse({ percent: optionalText(formData, "percent") ?? "" });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data, message } = await adminRequest({
      path: "admin/payments/settings/commission-rate",
      method: "PATCH",
      body: { commissionRate: percentToRate(form.data.percent) },
      schema: commissionRateSchema,
    });
    revalidatePath(ROUTES.settings);
    return { data, message };
  } catch (error) {
    return actionFailure(error, { action: "updateCommissionRate", percent: form.data.percent });
  }
}
