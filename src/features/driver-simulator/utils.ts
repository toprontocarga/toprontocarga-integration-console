import type { BadgeVariant } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import type { GeoPoint } from "@/lib/geo";
import {
  DELIVERED_STATUSES,
  GPS_INTERVAL_MS,
  IN_SERVICE_STATUSES,
  TRIP_STEP_LABELS,
  TRIP_STEP_ORDER,
} from "./constants";
import type { TripStep, TripStepId } from "./types";

export function isInService(status: string): boolean {
  return IN_SERVICE_STATUSES.includes(status);
}

export function isDelivered(status: string): boolean {
  return DELIVERED_STATUSES.includes(status);
}

/** The one step the backend accepts now, or null (before acceptance or after delivery). */
export function currentTripStep(status: string, arrived: boolean): TripStepId | null {
  switch (status) {
    case "driver_assigned":
      return "go-to-pickup";
    case "en_route_to_pickup":
      return arrived ? "pickup-proof" : "arrival";
    case "picked_up":
      return "start-trip";
    case "in_transit":
    case "near_destination":
      return "delivery";
    default:
      return null;
  }
}

/** Every step with its state: only the current one can be pressed. */
export function tripSteps(status: string, arrived: boolean): TripStep[] {
  const current = currentTripStep(status, arrived);
  const currentIndex = current
    ? TRIP_STEP_ORDER.indexOf(current)
    : isDelivered(status)
      ? TRIP_STEP_ORDER.length
      : -1;
  return TRIP_STEP_ORDER.map((id, index) => ({
    id,
    label: TRIP_STEP_LABELS[id],
    state: index < currentIndex ? "done" : index === currentIndex ? "current" : "pending",
  }));
}

export type TripLeg = { id: "pickup" | "dropoff"; label: string; target: GeoPoint };

/** The leg the GPS can replay now: to the pickup before arriving, to the drop-off on the trip. */
export function currentLeg(
  status: string,
  arrived: boolean,
  points: { pickup: GeoPoint; dropoff: GeoPoint },
): TripLeg | null {
  if (status === "en_route_to_pickup" && !arrived) {
    return { id: "pickup", label: "até à recolha", target: points.pickup };
  }
  if (status === "in_transit" || status === "near_destination") {
    return { id: "dropoff", label: "até à entrega", target: points.dropoff };
  }
  return null;
}

/** Points of a leg replayed in `seconds`, one per GPS tick (at least one). */
export function legPointCount(seconds: number): number {
  return Math.max(1, Math.round((seconds * 1000) / GPS_INTERVAL_MS));
}

/** When the trip started: the delivery code SMS is the first one after it. */
export function tripStartedAt(
  history: readonly { status: string; createdAt: string }[],
): string | undefined {
  return history.find((entry) => entry.status === "in_transit")?.createdAt;
}

export function driverSimulatorHref(personaId?: string): string {
  return personaId
    ? `${ROUTES.driverSimulator}?persona=${encodeURIComponent(personaId)}`
    : ROUTES.driverSimulator;
}

export function botStatusVariant(status: string): BadgeVariant {
  if (status === "RUNNING") return "info";
  if (status === "DELIVERED") return "success";
  if (status === "FAILED") return "error";
  return "default";
}
