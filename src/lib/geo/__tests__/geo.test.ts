import { describe, expect, it } from "vitest";
import { distanceMeters, formatPoint, offsetPoint, pointsAlong, roundPoint } from "../geo";

const MUTAMBA = { lat: -8.8383, lng: 13.2344 };

describe("distanceMeters", () => {
  it("is zero for the same point and symmetric", () => {
    const talatona = { lat: -8.9157, lng: 13.1868 };

    expect(distanceMeters(MUTAMBA, MUTAMBA)).toBe(0);
    expect(distanceMeters(MUTAMBA, talatona)).toBeCloseTo(distanceMeters(talatona, MUTAMBA), 6);
  });

  it("measures about 111 km per degree of latitude", () => {
    const north = { lat: MUTAMBA.lat + 1, lng: MUTAMBA.lng };

    expect(distanceMeters(MUTAMBA, north) / 1000).toBeCloseTo(111.2, 0);
  });
});

describe("offsetPoint", () => {
  it("lands at the asked distance and bearing", () => {
    const point = offsetPoint(MUTAMBA, 500, 45);

    expect(distanceMeters(MUTAMBA, point)).toBeGreaterThan(499);
    expect(distanceMeters(MUTAMBA, point)).toBeLessThan(501);
    // North-east: higher latitude (less negative) and higher longitude
    expect(point.lat).toBeGreaterThan(MUTAMBA.lat);
    expect(point.lng).toBeGreaterThan(MUTAMBA.lng);
  });

  it("keeps six decimals", () => {
    const point = offsetPoint(MUTAMBA, 3000, 135);

    expect(point.lat.toString().split(".")[1]!.length).toBeLessThanOrEqual(6);
    expect(point.lng.toString().split(".")[1]!.length).toBeLessThanOrEqual(6);
  });
});

describe("pointsAlong", () => {
  it("returns the points after the start, ending on the target", () => {
    const target = { lat: -8.8283, lng: 13.2444 };
    const points = pointsAlong(MUTAMBA, target, 4);

    expect(points).toHaveLength(4);
    expect(points[0]).toEqual({ lat: -8.8358, lng: 13.2369 });
    expect(points.at(-1)).toEqual(target);
  });

  it("returns at least the target", () => {
    expect(pointsAlong(MUTAMBA, { lat: -8.8, lng: 13.2 }, 0)).toEqual([{ lat: -8.8, lng: 13.2 }]);
  });
});

describe("roundPoint and formatPoint", () => {
  it("round to six decimals and show five", () => {
    const point = roundPoint({ lat: -8.838312345, lng: 13.234467891 });

    expect(point).toEqual({ lat: -8.838312, lng: 13.234468 });
    expect(formatPoint(point)).toBe("-8.83831, 13.23447");
  });
});
