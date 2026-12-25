import { describe, expect, it } from "vitest";
import {
  botStatusVariant,
  currentLeg,
  currentTripStep,
  driverSimulatorHref,
  isDelivered,
  isInService,
  legPointCount,
  tripStartedAt,
  tripSteps,
} from "../utils";

const POINTS = { pickup: { lat: -8.835, lng: 13.238 }, dropoff: { lat: -8.854, lng: 13.257 } };

describe("currentTripStep", () => {
  it.each([
    ["driver_assigned", false, "go-to-pickup"],
    ["en_route_to_pickup", false, "arrival"],
    ["en_route_to_pickup", true, "pickup-proof"],
    ["picked_up", false, "start-trip"],
    ["in_transit", false, "delivery"],
    ["near_destination", false, "delivery"],
    ["searching_driver", false, null],
    ["delivered", false, null],
  ] as const)("%s (arrived %s) → %s", (status, arrived, step) => {
    expect(currentTripStep(status, arrived)).toBe(step);
  });
});

describe("tripSteps", () => {
  it("marks the steps before the current one as done", () => {
    const steps = tripSteps("picked_up", true);

    expect(steps.map((step) => step.state)).toEqual(["done", "done", "done", "current", "pending"]);
    expect(steps[3]).toEqual({ id: "start-trip", label: "Iniciar viagem", state: "current" });
  });

  it("marks every step done after the delivery and none before acceptance", () => {
    expect(tripSteps("completed", false).every((step) => step.state === "done")).toBe(true);
    expect(tripSteps("searching_driver", false).every((step) => step.state === "pending")).toBe(
      true,
    );
  });
});

describe("currentLeg", () => {
  it("drives to the pickup until the arrival, then to the drop-off on the trip", () => {
    expect(currentLeg("en_route_to_pickup", false, POINTS)).toEqual({
      id: "pickup",
      label: "até à recolha",
      target: POINTS.pickup,
    });
    expect(currentLeg("en_route_to_pickup", true, POINTS)).toBeNull();
    expect(currentLeg("picked_up", true, POINTS)).toBeNull();
    expect(currentLeg("in_transit", true, POINTS)).toMatchObject({
      id: "dropoff",
      target: POINTS.dropoff,
    });
  });
});

describe("legPointCount", () => {
  it("sends one point every 3 s, at least one", () => {
    expect(legPointCount(15)).toBe(5);
    expect(legPointCount(300)).toBe(100);
    expect(legPointCount(1)).toBe(1);
  });
});

describe("status helpers", () => {
  it("tell trips in service from delivered ones", () => {
    expect(isInService("in_transit")).toBe(true);
    expect(isInService("delivered")).toBe(false);
    expect(isDelivered("completed")).toBe(true);
    expect(isDelivered("in_transit")).toBe(false);
  });

  it("find when the trip started", () => {
    const history = [
      { status: "picked_up", createdAt: "2026-12-24T09:35:00.000Z" },
      { status: "in_transit", createdAt: "2026-12-24T09:40:00.000Z" },
    ];

    expect(tripStartedAt(history)).toBe("2026-12-24T09:40:00.000Z");
    expect(tripStartedAt(history.slice(0, 1))).toBeUndefined();
  });

  it("build the simulator link and the bot badge", () => {
    expect(driverSimulatorHref("abc")).toBe("/simulators/driver?persona=abc");
    expect(driverSimulatorHref()).toBe("/simulators/driver");
    expect(botStatusVariant("RUNNING")).toBe("info");
    expect(botStatusVariant("DELIVERED")).toBe("success");
    expect(botStatusVariant("FAILED")).toBe("error");
    expect(botStatusVariant("STOPPED")).toBe("default");
  });
});
