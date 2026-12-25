"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import { getFreight, type FreightDetail } from "@/features/freights";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { ApiError } from "@/lib/api/errors";
import { personaRequest } from "@/lib/api/persona-client";
import type { GeoPoint } from "@/lib/geo";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { GPS_ACCURACY_M, PLACEHOLDER_PNG_BASE64 } from "../constants";
import {
  acceptedFreightSchema,
  deliveryFormSchema,
  driverLocationSchema,
  positionFormSchema,
  tripStepResultSchema,
} from "../schemas/driver-simulator.schema";

type StepResult = ActionResult<null>;

type CheckedIds =
  | { ok: true; personaId: string; freightId: string }
  | { ok: false; failure: { error: Record<string, string[] | undefined> } };

/** Ids bound to the actions travel through the browser: checked before reaching a path. */
function checkIds(personaId: string, freightId: string): CheckedIds {
  const persona = resourceIdSchema.safeParse(personaId);
  if (!persona.success) return { ok: false, failure: validationFailure(persona.error) };
  const freight = resourceIdSchema.safeParse(freightId);
  if (!freight.success) return { ok: false, failure: validationFailure(freight.error) };
  return { ok: true, personaId: persona.data, freightId: freight.data };
}

/** The phone's position as the driver API reads it on every trip step. */
function proofLocation(point: GeoPoint) {
  return { latitude: point.lat, longitude: point.lng, accuracy: GPS_ACCURACY_M };
}

/** The 1x1 PNG the proofs carry instead of a photo. */
function placeholderPhoto(): Blob {
  const bytes = Uint8Array.from(atob(PLACEHOLDER_PNG_BASE64), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

async function loadFreight(freightId: string): Promise<FreightDetail> {
  const result = await getFreight(freightId);
  if (result.status === "ok") return result.freight;
  throw new ApiError(result.status === "not-found" ? "Frete não encontrado." : result.message, {
    kind: "http",
    service: "admin",
    path: `admin/dev/freights/${freightId}`,
  });
}

/** The GPS jumps to where the step happens, so tracking and the proof agree. */
async function moveTo(personaId: string, point: GeoPoint): Promise<void> {
  await personaRequest({
    personaId,
    as: "driver",
    path: "driver/location",
    method: "PATCH",
    body: { lat: point.lat, lng: point.lng },
    schema: driverLocationSchema,
  });
}

async function runStep(
  action: string,
  personaId: string,
  freightId: string,
  step: () => Promise<string>,
): Promise<StepResult> {
  const checked = checkIds(personaId, freightId);
  if (!checked.ok) return checked.failure;
  try {
    const message = await step();
    revalidatePath(ROUTES.driverSimulator);
    return { data: null, message };
  } catch (error) {
    return actionFailure(error, {
      action,
      personaId: checked.personaId,
      freightId: checked.freightId,
    });
  }
}

/** `POST driver/freights/:id/accept` as the persona (UC-MOT-07). */
export async function acceptOffer(personaId: string, freightId: string): Promise<StepResult> {
  return runStep("acceptOffer", personaId, freightId, async () => {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/accept`,
      method: "POST",
      body: {},
      schema: acceptedFreightSchema,
    });
    return `Frete ${data.trackingCode} aceite.`;
  });
}

/** `POST driver/freights/:id/go-to-pickup` from where the driver is (UC-MOT-31). */
export async function goToPickup(
  personaId: string,
  freightId: string,
  from: GeoPoint,
): Promise<StepResult> {
  const position = positionFormSchema.safeParse(from);
  if (!position.success) return validationFailure(position.error);
  return runStep("goToPickup", personaId, freightId, async () => {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/go-to-pickup`,
      method: "POST",
      body: proofLocation(position.data),
      schema: tripStepResultSchema,
      envelope: false,
    });
    return data.message ?? "A caminho da recolha.";
  });
}

/** `POST driver/freights/:id/arrival` at the pickup point (UC-MOT-09; the status stays). */
export async function registerArrival(personaId: string, freightId: string): Promise<StepResult> {
  return runStep("registerArrival", personaId, freightId, async () => {
    const freight = await loadFreight(freightId);
    await moveTo(personaId, freight.pickup);
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/arrival`,
      method: "POST",
      body: proofLocation(freight.pickup),
      schema: tripStepResultSchema,
      envelope: false,
    });
    return data.message ?? "Chegada ao local de recolha registada.";
  });
}

/** `POST driver/freights/:id/pickup-proof` with the test photo (UC-MOT-10): "Carga recolhida". */
export async function capturePickupProof(
  personaId: string,
  freightId: string,
): Promise<StepResult> {
  return runStep("capturePickupProof", personaId, freightId, async () => {
    const freight = await loadFreight(freightId);
    const form = new FormData();
    form.append("photo", placeholderPhoto(), "consola-recolha.png");
    const location = proofLocation(freight.pickup);
    form.append("latitude", String(location.latitude));
    form.append("longitude", String(location.longitude));
    form.append("accuracy", String(location.accuracy));
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/pickup-proof`,
      method: "POST",
      formData: form,
      schema: tripStepResultSchema,
      envelope: false,
    });
    return data.message ?? "Prova de recolha registada.";
  });
}

/** `POST driver/freights/:id/start-trip` (UC-MOT-11): the backend sends the delivery code. */
export async function startTrip(personaId: string, freightId: string): Promise<StepResult> {
  return runStep("startTrip", personaId, freightId, async () => {
    const freight = await loadFreight(freightId);
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/start-trip`,
      method: "POST",
      body: proofLocation(freight.pickup),
      schema: tripStepResultSchema,
      envelope: false,
    });
    return data.message ?? "Viagem iniciada.";
  });
}

/**
 * `POST driver/freights/:id/pod` at the drop-off (UC-MOT-12): test photo, who received and, on
 * heavy freight (the ones with a delivery code), the code and a test signature.
 */
export async function deliverFreight(
  personaId: string,
  freightId: string,
  _previous: ActionState<null>,
  formData: FormData,
): Promise<StepResult> {
  const form = deliveryFormSchema.safeParse({
    recipientName: optionalText(formData, "recipientName") ?? "",
    deliveryCode: optionalText(formData, "deliveryCode"),
  });
  if (!form.success) return validationFailure(form.error);
  return runStep("deliverFreight", personaId, freightId, async () => {
    const freight = await loadFreight(freightId);
    const needsCode = freight.deliveryCode !== null;
    if (needsCode && !form.data.deliveryCode) {
      throw new ApiError("Este frete pede o código de entrega: copia-o da caixa de saída.", {
        kind: "configuration",
        service: "driver",
        path: `driver/freights/${freightId}/pod`,
      });
    }
    await moveTo(personaId, freight.dropoff);
    const pod = new FormData();
    pod.append("photo", placeholderPhoto(), "consola-entrega.png");
    if (needsCode) pod.append("signature", placeholderPhoto(), "consola-assinatura.png");
    pod.append("recipientName", form.data.recipientName);
    if (form.data.deliveryCode) pod.append("deliveryOtp", form.data.deliveryCode);
    const location = proofLocation(freight.dropoff);
    pod.append("latitude", String(location.latitude));
    pod.append("longitude", String(location.longitude));
    pod.append("accuracy", String(location.accuracy));
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/pod`,
      method: "POST",
      formData: pod,
      schema: tripStepResultSchema,
      envelope: false,
    });
    return data.message ?? "Carga entregue.";
  });
}
