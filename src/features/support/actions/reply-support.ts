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
import { supportMessageSchema, supportReplyFormSchema } from "../schemas/support.schema";
import { supportConversationHref } from "../utils";

/**
 * Answers a conversation as the service admin (`POST admin/support/conversations/:id/messages`).
 * The first answer assigns the conversation to the console; with "encerrar" it is closed after
 * the message, and closing without text leaves the backend's closing line (UC-ADM-22).
 */
export async function replySupportConversation(
  conversationId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const id = resourceIdSchema.safeParse(conversationId);
  if (!id.success) return validationFailure(id.error);
  const form = supportReplyFormSchema.safeParse({
    message: optionalText(formData, "message"),
    closeConversation: formData.get("closeConversation") === "on",
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { message } = await adminRequest({
      path: `admin/support/conversations/${encodeURIComponent(id.data)}/messages`,
      method: "POST",
      body: form.data,
      schema: supportMessageSchema,
    });
    revalidatePath(supportConversationHref(id.data));
    revalidatePath(ROUTES.support);
    return { data: null, message: message || "Resposta enviada." };
  } catch (error) {
    return actionFailure(
      error,
      { action: "replySupportConversation", conversationId: id.data },
      { fields: ["message"] },
    );
  }
}
