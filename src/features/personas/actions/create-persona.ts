"use server";

import { revalidatePath } from "next/cache";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { adminRequest } from "@/lib/api/admin-client";
import { ROUTES } from "@/constants/routes";
import { createPersonaFormSchema, personaSchema } from "../schemas/persona.schema";
import type { Persona } from "../types";
import { personaName } from "../utils";

/**
 * `POST admin/dev/personas` (dev tools): a test account ready to use. A customer with approved KYC
 * and a funded wallet; a driver approved, with documents, a verified vehicle, an active wallet and
 * a position. Its SMS go to a +244 900 number that reaches nobody and land in the outbox.
 */
export async function createPersona(
  _previous: ActionState<Persona>,
  formData: FormData,
): Promise<ActionResult<Persona>> {
  const form = createPersonaFormSchema.safeParse({
    kind: optionalText(formData, "kind") ?? "",
    firstName: optionalText(formData, "firstName"),
    lastName: optionalText(formData, "lastName"),
    label: optionalText(formData, "label"),
    initialBalanceAoa: optionalText(formData, "initialBalanceAoa"),
    vehicleTypeCode: optionalText(formData, "vehicleTypeCode"),
    lat: optionalText(formData, "lat"),
    lng: optionalText(formData, "lng"),
  });
  if (!form.success) return validationFailure(form.error);

  try {
    const { data } = await adminRequest({
      path: "admin/dev/personas",
      method: "POST",
      body: form.data,
      schema: personaSchema,
    });
    revalidatePath(ROUTES.personas);
    return { data, message: `Persona criada: ${personaName(data)} (${data.phone ?? data.email}).` };
  } catch (error) {
    return actionFailure(error, { action: "createPersona", kind: form.data.kind });
  }
}
