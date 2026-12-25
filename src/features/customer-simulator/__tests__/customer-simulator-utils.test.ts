import { describe, expect, it } from "vitest";
import { distanceMeters } from "@/lib/geo";
import { buildDevUser, buildDriver } from "@/tests/fixtures/dev-user";
import {
  customerSimulatorHref,
  defaultWeightKg,
  proposeDropoff,
  proposePickup,
  toTargetDriver,
} from "../utils";

const DRIVER_POSITION = { lat: -8.8383, lng: 13.2344 };

describe("proposePickup and proposeDropoff", () => {
  it("put the pickup about 500 m from the driver and the drop-off 3 km further", () => {
    const pickup = proposePickup(DRIVER_POSITION);
    const dropoff = proposeDropoff(pickup);

    expect(Math.round(distanceMeters(DRIVER_POSITION, pickup))).toBe(500);
    expect(Math.round(distanceMeters(pickup, dropoff))).toBe(3000);
  });
});

describe("defaultWeightKg", () => {
  it("fits the vehicle of the target driver", () => {
    expect(defaultWeightKg(1500)).toBe(20);
    expect(defaultWeightKg(10)).toBe(10);
    expect(defaultWeightKg(null)).toBe(20);
  });
});

describe("toTargetDriver", () => {
  it("takes the first driver of the search with its verified vehicle", () => {
    const customer = buildDevUser();
    const driver = buildDevUser({
      id: "driver-user",
      firstName: "Bruno",
      lastName: "Mendes",
      role: "DRIVER",
      driver: buildDriver({
        vehicles: [
          {
            ...buildDriver().vehicles[0]!,
            id: "pending",
            vehicleTypeCode: "camiao",
            verified: false,
          },
          buildDriver().vehicles[0]!,
        ],
      }),
    });

    expect(toTargetDriver([customer, driver])).toEqual({
      userId: "driver-user",
      name: "Bruno Mendes",
      phone: "+244923000111",
      status: "OFFLINE",
      position: DRIVER_POSITION,
      vehicleTypeCode: "carrinha",
      vehicleTypeName: "Carrinha",
      capacityKg: 1500,
    });
  });

  it("finds nothing without a driver and keeps a driver with no verified vehicle", () => {
    expect(toTargetDriver([buildDevUser()])).toBeNull();
    const noVehicle = buildDevUser({
      role: "DRIVER",
      driver: buildDriver({ vehicles: [], position: null }),
    });
    expect(toTargetDriver([noVehicle])).toMatchObject({ vehicleTypeCode: null, position: null });
  });
});

describe("customerSimulatorHref", () => {
  it("keeps only the parameters given", () => {
    expect(customerSimulatorHref({})).toBe("/simulators/customer");
    expect(customerSimulatorHref({ persona: "p-1", driver: "+244 923", freight: "TP-1" })).toBe(
      "/simulators/customer?persona=p-1&driver=%2B244+923&freight=TP-1",
    );
  });
});
