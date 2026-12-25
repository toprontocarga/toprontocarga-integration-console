import { ROUTES } from "@/constants/routes";
import type { DevUser } from "@/features/users";
import { offsetPoint, type GeoPoint } from "@/lib/geo";
import {
  DEFAULT_WEIGHT_KG,
  DROPOFF_BEARING_DEGREES,
  DROPOFF_DISTANCE_M,
  PICKUP_BEARING_DEGREES,
  PICKUP_DISTANCE_M,
} from "./constants";
import type { TargetDriver } from "./types";

/** The pickup the console proposes: about 500 m from the target driver. */
export function proposePickup(driverPosition: GeoPoint): GeoPoint {
  return offsetPoint(driverPosition, PICKUP_DISTANCE_M, PICKUP_BEARING_DEGREES);
}

/** The drop-off proposed when none is chosen: 3 km from the pickup. */
export function proposeDropoff(pickup: GeoPoint): GeoPoint {
  return offsetPoint(pickup, DROPOFF_DISTANCE_M, DROPOFF_BEARING_DEGREES);
}

/** A weight the target driver's vehicle carries. */
export function defaultWeightKg(capacityKg: number | null): number {
  return capacityKg ? Math.min(DEFAULT_WEIGHT_KG, capacityKg) : DEFAULT_WEIGHT_KG;
}

/**
 * The first driver of a search, with its verified vehicle: matching offers a freight only to
 * drivers with a verified vehicle of the freight's type.
 */
export function toTargetDriver(users: readonly DevUser[]): TargetDriver | null {
  const user = users.find((item) => item.driver !== null);
  if (!user?.driver) return null;
  const vehicle = user.driver.vehicles.find((item) => item.verified) ?? null;
  return {
    userId: user.id,
    name: `${user.firstName} ${user.lastName}`,
    phone: user.phone,
    status: user.driver.status,
    position: user.driver.position
      ? { lat: user.driver.position.lat, lng: user.driver.position.lng }
      : null,
    vehicleTypeCode: vehicle?.vehicleTypeCode ?? null,
    vehicleTypeName: vehicle?.vehicleTypeName ?? null,
    capacityKg: vehicle?.capacityKg ?? null,
  };
}

export interface CustomerSimulatorParams {
  persona?: string;
  driver?: string;
  freight?: string;
}

export function customerSimulatorHref(params: CustomerSimulatorParams): string {
  const query = new URLSearchParams();
  if (params.persona) query.set("persona", params.persona);
  if (params.driver) query.set("driver", params.driver);
  if (params.freight) query.set("freight", params.freight);
  const value = query.toString();
  return value ? `${ROUTES.customerSimulator}?${value}` : ROUTES.customerSimulator;
}
