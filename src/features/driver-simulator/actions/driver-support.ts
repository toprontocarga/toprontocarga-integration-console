"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { personaRequest } from "@/lib/api/persona-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { driverSupportFormSchema } from "../schemas/driver-support.schema";

const anything = z.unknown();

/**
 * The driver persona writes to support (UC-MOT-34): in its open conversation when there is one
 * (`POST driver/support/conversations/:id/messages`), otherwise in a new one with the topic
 * (`POST driver/support/conversations`). The console's support page gets it in real time.
 */
export async function writeToSupport(
  personaId: string,
  conversationId: string | null,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const persona = resourceIdSchema.safeParse(personaId);
  if (!persona.success) return validationFailure(persona.error);
  const conversation = conversationId === null ? null : resourceIdSchema.safeParse(conversationId);
  if (conversation && !conversation.success) return validationFailure(conversation.error);
  const form = driverSupportFormSchema.safeParse({
    topic: conversation ? undefined : optionalText(formData, "topic"),
    message: optionalText(formData, "message") ?? "",
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { message } = await personaRequest({
      personaId: persona.data,
      as: "driver",
      method: "POST",
      path: conversation
        ? `driver/support/conversations/${encodeURIComponent(conversation.data)}/messages`
        : "driver/support/conversations",
      body: conversation ? { message: form.data.message } : form.data,
      schema: anything,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data: null, message: message || "Mensagem enviada ao suporte." };
  } catch (error) {
    return actionFailure(
      error,
      { action: "writeToSupport", conversationId },
      { fields: ["topic", "message"] },
    );
  }
}
