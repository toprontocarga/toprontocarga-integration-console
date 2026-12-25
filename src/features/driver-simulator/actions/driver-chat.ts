"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import { chatMessageFormSchema, ratingFormSchema } from "@/features/freights";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { personaRequest } from "@/lib/api/persona-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { z } from "zod";

const anything = z.unknown();

/** `POST driver/freights/:id/chat/messages` as the driver persona (UC-MOT-31 chat). */
export async function sendDriverChatMessage(
  personaId: string,
  freightId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const persona = resourceIdSchema.safeParse(personaId);
  const freight = resourceIdSchema.safeParse(freightId);
  if (!persona.success) return validationFailure(persona.error);
  if (!freight.success) return validationFailure(freight.error);
  const form = chatMessageFormSchema.safeParse({ text: optionalText(formData, "text") ?? "" });
  if (!form.success) return validationFailure(form.error);
  try {
    const { message } = await personaRequest({
      personaId: persona.data,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freight.data)}/chat/messages`,
      method: "POST",
      body: { type: "text", text: form.data.text },
      schema: anything,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data: null, message: message || "Mensagem enviada." };
  } catch (error) {
    return actionFailure(error, { action: "sendDriverChatMessage", freightId: freight.data });
  }
}

/** `POST driver/freights/:id/rating`: the driver rates the customer after the delivery. */
export async function rateCustomer(
  personaId: string,
  freightId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const persona = resourceIdSchema.safeParse(personaId);
  const freight = resourceIdSchema.safeParse(freightId);
  if (!persona.success) return validationFailure(persona.error);
  if (!freight.success) return validationFailure(freight.error);
  const form = ratingFormSchema.safeParse({
    stars: optionalText(formData, "stars") ?? "",
    comment: optionalText(formData, "comment"),
  });
  if (!form.success) return validationFailure(form.error);
  try {
    const { message } = await personaRequest({
      personaId: persona.data,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freight.data)}/rating`,
      method: "POST",
      body: form.data,
      schema: anything,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data: null, message: message || "Avaliação registada." };
  } catch (error) {
    return actionFailure(error, { action: "rateCustomer", freightId: freight.data });
  }
}
