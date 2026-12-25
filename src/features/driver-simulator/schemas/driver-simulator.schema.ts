import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";

// Driver API routes the console calls as a driver persona (the app's routes), and the backend's
// driver bot (`admin/dev/simulations/driver`, dev tools PR4).

/** `GET driver/status`, `PATCH driver/status/online|offline`. */
export const driverStatusSchema = z.object({
  status: z.string(),
  isVerified: z.boolean(),
  inMatchingPool: z.boolean(),
  lastOnlineAt: z.string().nullable(),
  eligibility: z.object({
    isAccountApproved: z.boolean(),
    hasExpiredDocuments: z.boolean(),
    isSuspended: z.boolean().optional(),
    hasActiveWallet: z.boolean().optional(),
    hasVerifiedVehicle: z.boolean().optional(),
  }),
});

/** `GET driver/freights/offers`: freights looking for a driver near the persona. */
export const driverOfferSchema = z
  .object({
    freightId: z.string(),
    trackingCode: z.string(),
    price: decimalKwanzasToCents,
    recipientName: z.string(),
    weightKg: z.number(),
    pickupLat: z.number(),
    pickupLng: z.number(),
    distanceKm: z.number(),
    createdAt: z.string(),
  })
  .transform(({ price, ...offer }) => ({ ...offer, priceCents: price }));

export const driverOfferListSchema = z.array(driverOfferSchema);

const navigationTargetSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  street: z.string(),
  referencePoint: z.string(),
});

/** `GET driver/freights/:id`: only what the trip steps need. */
export const driverFreightSchema = z.object({
  id: z.string(),
  trackingCode: z.string(),
  status: z.string(),
  recipientName: z.string(),
  /** Set by "Registar a chegada"; the status stays "a caminho da recolha". */
  pickupArrivedAt: z.string().nullable().optional(),
  navigation: z
    .object({ pickup: navigationTargetSchema, dropoff: navigationTargetSchema })
    .nullable()
    .optional(),
});

/** `POST driver/freights/:id/accept` (with envelope). */
export const acceptedFreightSchema = z.object({
  freightId: z.string(),
  trackingCode: z.string(),
  status: z.string(),
});

/** The trip steps answer with the result itself, without envelope; only `message` is read. */
export const tripStepResultSchema = z.object({ message: z.string().optional() });

/** `PATCH driver/location`. */
export const driverLocationSchema = z.object({
  currentLat: z.number(),
  currentLng: z.number(),
  locationUpdatedAt: z.string(),
});

/** `GET driver/freights/:id/rating`: whether the persona can still rate the customer. */
export const customerRatingStatusSchema = z.object({
  canRate: z.boolean(),
  reason: z.string().nullable(),
  rating: z.object({ stars: z.number(), comment: z.string().nullable() }).nullable(),
});

const pointSchema = z.object({ lat: z.number(), lng: z.number() });

/** One trip of the backend's driver bot, kept 24 h in Redis. */
export const botSimulationSchema = z.object({
  id: z.string(),
  driverUserId: z.string(),
  /** RUNNING, DELIVERED, FAILED, STOPPED or EXPIRED. */
  status: z.string(),
  /** Next step (DONE when it ended well). */
  phase: z.string(),
  requestedFreightRef: z.string().nullable(),
  freight: z.object({ id: z.string(), trackingCode: z.string() }).nullable(),
  settings: z.object({
    legSeconds: z.number(),
    pauseSeconds: z.number(),
    waitForOfferMinutes: z.number(),
  }),
  position: pointSchema.nullable(),
  events: z.array(z.object({ at: z.string(), phase: z.string(), message: z.string() })),
  error: z.object({ code: z.string(), message: z.string() }).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  finishedAt: z.string().nullable(),
});

export const botSimulationListSchema = z.array(botSimulationSchema);

const coordinate = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).min(min, message).max(max, message);

/** "Definir posição" and each GPS point of the replay. */
export const positionFormSchema = z.object({
  lat: coordinate(-90, 90, "Latitude inválida."),
  lng: coordinate(-180, 180, "Longitude inválida."),
});

/** `POST /api/simulators/driver/location`: one GPS point sent by the tab. */
export const locationRequestSchema = positionFormSchema.extend({
  personaId: z.guid("Persona inválida."),
});

/** "Entregar": who received and, on heavy freight, the code from the outbox. */
export const deliveryFormSchema = z.object({
  recipientName: z.string().trim().min(1, "Indica quem recebeu a carga."),
  deliveryCode: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, "O código de entrega tem 4 a 8 algarismos.")
    .optional(),
});

/** "Pôr o bot a conduzir": same limits as the backend. */
export const botStartFormSchema = z.object({
  freightRef: z.string().trim().min(1).optional(),
  legSeconds: z.coerce
    .number({ error: "Indica os segundos de cada trajeto." })
    .int()
    .min(20, "Cada trajeto dura pelo menos 20 s.")
    .max(1800, "Cada trajeto dura no máximo 1800 s.")
    .optional(),
  pauseSeconds: z.coerce
    .number({ error: "Indica a pausa em segundos." })
    .int()
    .min(0, "A pausa não pode ser negativa.")
    .max(600, "A pausa vai até 600 s.")
    .optional(),
});
