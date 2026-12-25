import { z } from "zod";

// Bodies of the console's own Route Handlers, read by the simulator in the browser.

/** `GET /api/simulators/driver/offers` (offers already in cents). */
export const offersSnapshotSchema = z.object({
  offers: z.array(
    z.object({
      freightId: z.string(),
      trackingCode: z.string(),
      priceCents: z.number(),
      recipientName: z.string(),
      weightKg: z.number(),
      pickupLat: z.number(),
      pickupLng: z.number(),
      distanceKm: z.number(),
      createdAt: z.string(),
    }),
  ),
  fetchedAt: z.string(),
});

/** `POST /api/simulators/driver/location`. */
export const locationSnapshotSchema = z.object({
  position: z.object({ lat: z.number(), lng: z.number() }),
  updatedAt: z.string(),
});

export const routeFailureSchema = z.object({ message: z.string() });
