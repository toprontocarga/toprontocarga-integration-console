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
import { botSimulationSchema, botStartFormSchema } from "../schemas/driver-simulator.schema";
import type { BotSimulation } from "../types";

/**
 * `POST admin/dev/simulations/driver` (dev tools): the backend's bot drives the persona through the
 * whole trip, GPS included, without the console open. Without a freight it takes the first offer.
 */
export async function startBot(
  personaId: string,
  _previous: ActionState<BotSimulation>,
  formData: FormData,
): Promise<ActionResult<BotSimulation>> {
  const persona = resourceIdSchema.safeParse(personaId);
  if (!persona.success) return validationFailure(persona.error);
  const form = botStartFormSchema.safeParse({
    freightRef: optionalText(formData, "freightRef"),
    legSeconds: optionalText(formData, "legSeconds"),
    pauseSeconds: optionalText(formData, "pauseSeconds"),
  });
  if (!form.success) return validationFailure(form.error);
  try {
    const { data } = await adminRequest({
      path: "admin/dev/simulations/driver",
      method: "POST",
      body: { driverUserId: persona.data, ...form.data },
      schema: botSimulationSchema,
    });
    revalidatePath(ROUTES.driverSimulator);
    return {
      data,
      message: data.requestedFreightRef
        ? `Bot a conduzir para o frete ${data.requestedFreightRef}.`
        : "Bot à espera da primeira oferta.",
    };
  } catch (error) {
    return actionFailure(error, { action: "startBot", personaId: persona.data });
  }
}

/** `POST admin/dev/simulations/driver/:id/stop`: the bot stops where it is. */
export async function stopBot(simulationId: string): Promise<ActionResult<BotSimulation>> {
  const id = resourceIdSchema.safeParse(simulationId);
  if (!id.success) return validationFailure(id.error);
  try {
    const { data, message } = await adminRequest({
      path: `admin/dev/simulations/driver/${encodeURIComponent(id.data)}/stop`,
      method: "POST",
      schema: botSimulationSchema,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data, message: message || "Bot parado." };
  } catch (error) {
    return actionFailure(error, { action: "stopBot", simulationId: id.data });
  }
}
