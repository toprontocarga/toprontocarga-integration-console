/** A point on the map, in decimal degrees. */
export interface GeoPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** Great-circle distance in metres (haversine). */
export function distanceMeters(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** The point `meters` away from `origin` towards `bearingDegrees` (0 = north, 90 = east). */
export function offsetPoint(origin: GeoPoint, meters: number, bearingDegrees: number): GeoPoint {
  const angular = meters / EARTH_RADIUS_M;
  const bearing = toRadians(bearingDegrees);
  const lat1 = toRadians(origin.lat);
  const lng1 = toRadians(origin.lng);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return roundPoint({ lat: toDegrees(lat2), lng: toDegrees(lng2) });
}

/** Six decimals: about 11 cm, more than any phone GPS. */
export function roundPoint(point: GeoPoint): GeoPoint {
  return { lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) };
}

/**
 * `count` points in a straight line from `from` (excluded) to `to` (included): the GPS of a trip
 * leg, one point per tick. The map is not followed; the backend only needs plausible positions.
 */
export function pointsAlong(from: GeoPoint, to: GeoPoint, count: number): GeoPoint[] {
  const steps = Math.max(1, Math.round(count));
  return Array.from({ length: steps }, (_, index) => {
    const t = (index + 1) / steps;
    return roundPoint({
      lat: from.lat + (to.lat - from.lat) * t,
      lng: from.lng + (to.lng - from.lng) * t,
    });
  });
}

/** "-8.83830, 13.23440": coordinates as the team reads them. */
export function formatPoint(point: GeoPoint): string {
  return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}

/** OpenStreetMap page centred on the point, for a location the backend sent. */
export function mapHref(point: GeoPoint): string {
  return `https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}#map=17/${point.lat}/${point.lng}`;
}
