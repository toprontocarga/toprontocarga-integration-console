import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";

// Shapes of the dev tools routes `GET admin/dev/freights` and `GET admin/dev/freights/:freightRef`.
// Prices and payments are `Decimal(12,2)` kwanzas in the backend: converted to cents here.
// Status values stay plain strings, so a new backend status shows up instead of breaking the page.

const partySchema = z.object({
  userId: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
});

const freightFields = {
  id: z.string(),
  trackingCode: z.string(),
  /** The values the apps get, lowercase (`in_transit`). */
  status: z.string(),
  price: decimalKwanzasToCents,
  vehicleTypeCode: z.string(),
  sender: partySchema,
  driver: partySchema.extend({ driverId: z.string(), status: z.string() }).nullable(),
  /** "Street, city" of the pickup and of the drop-off. */
  origin: z.string(),
  destination: z.string(),
  hasOpenDispute: z.boolean(),
  hasOpenIncident: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
};

export const freightSummarySchema = z
  .object(freightFields)
  .transform(({ price, ...freight }) => ({ ...freight, priceCents: price }));

export const freightSummaryListSchema = z.array(freightSummarySchema);

const addressSchema = z.object({
  street: z.string(),
  referencePoint: z.string(),
  city: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
});

const statusEntrySchema = z.object({
  status: z.string(),
  note: z.string().nullable(),
  locationLabel: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  createdAt: z.string(),
});

const paymentSchema = z
  .object({
    id: z.string(),
    status: z.string(),
    method: z.string(),
    amountAoa: decimalKwanzasToCents,
    grossAmountAoa: decimalKwanzasToCents,
    commissionAoa: decimalKwanzasToCents,
    payoutAoa: decimalKwanzasToCents,
    paidOutAt: z.string().nullable(),
    failureReason: z.string().nullable(),
    createdAt: z.string(),
  })
  .transform(({ amountAoa, grossAmountAoa, commissionAoa, payoutAoa, ...payment }) => ({
    ...payment,
    amountCents: amountAoa,
    grossCents: grossAmountAoa,
    commissionCents: commissionAoa,
    payoutCents: payoutAoa,
  }));

export const freightDetailSchema = z
  .object({
    ...freightFields,
    pickup: addressSchema,
    dropoff: addressSchema,
    recipientName: z.string(),
    recipientPhone: z.string(),
    cargoTypeCode: z.string(),
    shipmentTypeCode: z.string(),
    weightKg: z.number(),
    quantity: z.number().int(),
    deliveryOption: z.string(),
    serviceLevel: z.string(),
    scheduledPickupAt: z.string().nullable(),
    matchingAttempts: z.number().int(),
    vehicle: z.object({ id: z.string(), plate: z.string() }).nullable(),
    /** Oldest first. */
    statusHistory: z.array(statusEntrySchema),
    payments: z.array(paymentSchema),
    /** State of the delivery code; the code itself is in the outbox (SMS to the recipient). */
    deliveryCode: z
      .object({
        status: z.string(),
        attempts: z.number().int(),
        resendCount: z.number().int(),
        lastSentAt: z.string(),
        usedAt: z.string().nullable(),
      })
      .nullable(),
    deliveryProof: z
      .object({ status: z.string(), flaggedForReview: z.boolean(), deliveredAt: z.string() })
      .nullable(),
  })
  .transform(({ price, ...freight }) => ({ ...freight, priceCents: price }));

/** `GET admin/freights/:freightId/chat` (support, read only): messages and status changes. */
export const freightChatSchema = z.object({
  freightId: z.string(),
  messages: z.array(
    z.object({
      id: z.string(),
      /** text, quick_reply, photo, location or system (a status change). */
      type: z.string(),
      /** customer, driver or company_member; null for system lines. */
      senderRole: z.string().nullable(),
      senderName: z.string().nullable(),
      text: z.string().nullable(),
      photoUrl: z.string().nullable(),
      location: z.object({ lat: z.number(), lng: z.number() }).nullable(),
      createdAt: z.string(),
    }),
  ),
});
