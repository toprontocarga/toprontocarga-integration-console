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
import { personaRequest } from "@/lib/api/persona-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import {
  driverLocationSchema,
  driverStatusSchema,
  positionFormSchema,
} from "../schemas/driver-simulator.schema";
import type { DriverStatus } from "../types";

async function setStatus(
  personaId: string,
  target: "online" | "offline",
): Promise<ActionResult<DriverStatus>> {
  const id = resourceIdSchema.safeParse(personaId);
  if (!id.success) return validationFailure(id.error);
  try {
    const { data, message } = await personaRequest({
      personaId: id.data,
      as: "driver",
      path: `driver/status/${target}`,
      method: "PATCH",
      schema: driverStatusSchema,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data, message };
  } catch (error) {
    return actionFailure(error, { action: `setDriver${target}`, personaId: id.data });
  }
}

/** `PATCH driver/status/online` as the persona (UC-MOT-06): enters matching if eligible. */
export async function setDriverOnline(personaId: string): Promise<ActionResult<DriverStatus>> {
  return setStatus(personaId, "online");
}

/** `PATCH driver/status/offline` as the persona: leaves matching. */
export async function setDriverOffline(personaId: string): Promise<ActionResult<DriverStatus>> {
  return setStatus(personaId, "offline");
}

/** `PATCH driver/location` as the persona: where the driver starts (the offers depend on it). */
export async function setDriverPosition(
  personaId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<ActionResult<null>> {
  const id = resourceIdSchema.safeParse(personaId);
  if (!id.success) return validationFailure(id.error);
  const form = positionFormSchema.safeParse({
    lat: optionalText(formData, "lat") ?? "",
    lng: optionalText(formData, "lng") ?? "",
  });
  if (!form.success) return validationFailure(form.error);
  try {
    await personaRequest({
      personaId: id.data,
      as: "driver",
      path: "driver/location",
      method: "PATCH",
      body: form.data,
      schema: driverLocationSchema,
    });
    revalidatePath(ROUTES.driverSimulator);
    return { data: null, message: "Posição do motorista atualizada." };
  } catch (error) {
    return actionFailure(error, { action: "setDriverPosition", personaId: id.data });
  }
}
