import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { apiRequest } from "@/lib/api/http-client";
import { getErrorMessage } from "@/lib/api/errors";
import { logger } from "@/lib/logger";
import { PERSONA_LIST_LIMIT } from "../constants";
import { personaListSchema, vehicleTypeOptionsSchema } from "../schemas/persona.schema";
import type { PersonaKind, PersonaListResult, VehicleTypeOption } from "../types";

/** Test personas, newest first, through `GET admin/dev/personas` (dev tools). */
export async function listPersonas(kind?: PersonaKind): Promise<PersonaListResult> {
  const params = new URLSearchParams({ limit: String(PERSONA_LIST_LIMIT) });
  if (kind) params.set("kind", kind);
  try {
    const { data } = await adminRequest({
      path: `admin/dev/personas?${params.toString()}`,
      schema: personaListSchema,
    });
    return { status: "ok", personas: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/**
 * Vehicle types a driver persona can get, from the catalog the customer app reads (public route).
 * Empty when the catalog does not answer: the form then takes the code as text.
 */
export async function getVehicleTypeOptions(): Promise<VehicleTypeOption[]> {
  try {
    const { data } = await apiRequest({
      service: "customer",
      path: "customer/pricing/catalog",
      schema: vehicleTypeOptionsSchema,
    });
    return data;
  } catch (error) {
    logger.warn("Vehicle types for personas unavailable", { message: getErrorMessage(error) });
    return [];
  }
}
