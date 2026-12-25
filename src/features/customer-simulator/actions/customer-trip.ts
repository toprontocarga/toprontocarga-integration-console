"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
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
import { receiptConfirmedSchema } from "../schemas/customer-simulator.schema";

const anything = z.unknown();

function checkIds(personaId: string, freightId: string) {
  const persona = resourceIdSchema.safeParse(personaId);
  if (!persona.success) return { ok: false as const, failure: validationFailure(persona.error) };
  const freight = resourceIdSchema.safeParse(freightId);
  if (!freight.success) return { ok: false as const, failure: validationFailure(freight.error) };
  return { ok: true as const, personaId: persona.data, freightId: freight.data };
}

/** `POST customer/freights/:id/confirm-receipt` as the persona: the service is completed. */
export async function confirmReceipt(
  personaId: string,
  freightId: string,
): Promise<ActionResult<null>> {
  const ids = checkIds(personaId, freightId);
  if (!ids.ok) return ids.failure;
  try {
    const { message } = await personaRequest({
      personaId: ids.personaId,
      as: "customer",
      path: `customer/freights/${encodeURIComponent(ids.freightId)}/confirm-receipt`,
      method: "POST",
      schema: receiptConfirmedSchema,
    });
    revalidatePath(ROUTES.customerSimulator);
    return { data: null, message: message || "Receção confirmada." };
  } catch (error) {
    return actionFailure(error, { action: "confirmReceipt", freightId: ids.freightId });
  }
}

/** `POST customer/freights/:id/chat/messages` as the customer persona. */
export async function sendCustomerChatMessage(
  personaId: string,
  freightId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const ids = checkIds(personaId, freightId);
  if (!ids.ok) return ids.failure;
  const form = chatMessageFormSchema.safeParse({ text: optionalText(formData, "text") ?? "" });
  if (!form.success) return validationFailure(form.error);
  try {
    const { message } = await personaRequest({
      personaId: ids.personaId,
      as: "customer",
      path: `customer/freights/${encodeURIComponent(ids.freightId)}/chat/messages`,
      method: "POST",
      body: { type: "text", text: form.data.text },
      schema: anything,
    });
    revalidatePath(ROUTES.customerSimulator);
    return { data: null, message: message || "Mensagem enviada." };
  } catch (error) {
    return actionFailure(error, { action: "sendCustomerChatMessage", freightId: ids.freightId });
  }
}

/** `POST customer/freights/:id/rating`: the customer rates the driver after the delivery. */
export async function rateDriver(
  personaId: string,
  freightId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const ids = checkIds(personaId, freightId);
  if (!ids.ok) return ids.failure;
  const form = ratingFormSchema.safeParse({
    stars: optionalText(formData, "stars") ?? "",
    comment: optionalText(formData, "comment"),
  });
  if (!form.success) return validationFailure(form.error);
  try {
    const { message } = await personaRequest({
      personaId: ids.personaId,
      as: "customer",
      path: `customer/freights/${encodeURIComponent(ids.freightId)}/rating`,
      method: "POST",
      body: form.data,
      schema: anything,
    });
    revalidatePath(ROUTES.customerSimulator);
    return { data: null, message: message || "Avaliação registada." };
  } catch (error) {
    return actionFailure(error, { action: "rateDriver", freightId: ids.freightId });
  }
}
