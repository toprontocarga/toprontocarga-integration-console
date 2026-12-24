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
import { companyReviewResultSchema, reviewFormSchema } from "../schemas/decisions.schema";

const formSchema = reviewFormSchema({ reasonMinLength: 1 });

export type CompanyReviewResult = z.infer<typeof companyReviewResultSchema>;

/** `POST admin/companies/:id/review`: decides the company's documents and its dashboard access. */
export async function reviewCompany(
  companyId: string,
  _previous: ActionState<CompanyReviewResult>,
  formData: FormData,
): Promise<ActionResult<CompanyReviewResult>> {
  const id = resourceIdSchema.safeParse(companyId);
  if (!id.success) return validationFailure(id.error);
  const form = formSchema.safeParse({
    decision: formData.get("decision"),
    reason: optionalText(formData, "reason"),
  });
  if (!form.success) return validationFailure(form.error);

  const approve = form.data.decision === "APPROVE";
  try {
    const { data } = await adminRequest({
      path: `admin/companies/${encodeURIComponent(id.data)}/review`,
      method: "POST",
      body: approve
        ? { decision: "APPROVE" }
        : { decision: "REJECT", rejectionReason: form.data.reason },
      schema: companyReviewResultSchema,
    });
    revalidatePath(ROUTES.approvals);
    return {
      data,
      message: approve
        ? "Empresa aprovada: o painel da empresa fica disponível."
        : "Empresa recusada: pode corrigir os documentos e submeter de novo.",
    };
  } catch (error) {
    return actionFailure(error, { action: "reviewCompany", companyId: id.data });
  }
}
