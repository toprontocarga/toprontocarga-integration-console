import "server-only";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { personaRequest } from "@/lib/api/persona-client";
import type { GeoPoint } from "@/lib/geo";
import { driverLocationSchema } from "../schemas/driver-simulator.schema";

export type LocationResult =
  | { status: "ok"; position: GeoPoint; updatedAt: string }
  | { status: "error"; message: string; httpStatus: number };

/** One GPS point of the replay: `PATCH driver/location` as the persona. */
export async function sendDriverLocation(
  personaId: string,
  point: GeoPoint,
): Promise<LocationResult> {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: "driver/location",
      method: "PATCH",
      body: { lat: point.lat, lng: point.lng },
      schema: driverLocationSchema,
    });
    return {
      status: "ok",
      position: { lat: data.currentLat, lng: data.currentLng },
      updatedAt: data.locationUpdatedAt,
    };
  } catch (error) {
    // A refusal of the backend (4xx) is the caller's; anything else is a failing upstream
    const httpStatus = isApiError(error) && error.status && error.status < 500 ? 422 : 502;
    return { status: "error", message: getErrorMessage(error), httpStatus };
  }
}
