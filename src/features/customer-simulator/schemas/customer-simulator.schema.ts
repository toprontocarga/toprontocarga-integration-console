import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";

// Customer API routes the console calls as a customer persona (the app's routes).

/** `POST customer/addresses/confirm`: only the id is used. */
export const confirmedAddressSchema = z.object({ id: z.string() });

/** `POST customer/pricing/calculate`. */
export const quoteSchema = z
  .object({
    id: z.string(),
    totalPriceAoa: decimalKwanzasToCents,
    vehicleTypeCode: z.string(),
    vehicleTypeName: z.string(),
    expiresAt: z.string(),
  })
  .transform(({ totalPriceAoa, ...quote }) => ({ ...quote, totalPriceCents: totalPriceAoa }));

/** `POST customer/freights`: only what the simulator follows. */
export const createdFreightSchema = z.object({
  id: z.string(),
  trackingCode: z.string(),
  status: z.string(),
});

/** `POST customer/freights/:id/confirm-receipt`. */
export const receiptConfirmedSchema = z.object({
  freightId: z.string(),
  trackingCode: z.string(),
  status: z.string(),
});

/** `GET customer/freights/:id/rating`: whether the persona can still rate the driver. */
export const driverRatingStatusSchema = z.object({
  canRate: z.boolean(),
  reason: z.string().nullable(),
  rating: z.object({ stars: z.number(), comment: z.string().nullable() }).nullable(),
});

const coordinate = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).min(min, message).max(max, message);

const street = (message: string) => z.string().trim().min(2, message);
const reference = z.string().trim().min(3, "O ponto de referência tem pelo menos 3 caracteres.");

/** "Cotar e criar frete": the two addresses, the cargo, the vehicle of the target driver. */
export const freightOrderFormSchema = z.object({
  pickupLat: coordinate(-90, 90, "Latitude de recolha inválida."),
  pickupLng: coordinate(-180, 180, "Longitude de recolha inválida."),
  pickupStreet: street("Indica a rua da recolha."),
  pickupReference: reference,
  dropoffLat: coordinate(-90, 90, "Latitude de entrega inválida."),
  dropoffLng: coordinate(-180, 180, "Longitude de entrega inválida."),
  dropoffStreet: street("Indica a rua da entrega."),
  dropoffReference: reference,
  description: z.string().trim().min(2, "Descreve a carga em pelo menos 2 caracteres."),
  weightKg: z.coerce
    .number({ error: "Indica o peso em kg." })
    .positive("O peso tem de ser maior que zero."),
  vehicleTypeCode: z.string().trim().min(1, "Falta o tipo de veículo do motorista alvo."),
  recipientName: z.string().trim().min(2, "O nome do destinatário tem pelo menos 2 caracteres."),
  recipientPhone: z.string().trim().min(9, "Indica o telefone do destinatário."),
});
