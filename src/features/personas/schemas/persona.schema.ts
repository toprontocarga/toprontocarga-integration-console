import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";

// Shapes of the dev tools routes `GET/POST admin/dev/personas` (backend PR3).

export const PERSONA_KINDS = ["CUSTOMER", "DRIVER"] as const;

const positionSchema = z.object({ lat: z.number(), lng: z.number() });

export const personaSchema = z.object({
  userId: z.string(),
  kind: z.enum(PERSONA_KINDS),
  /** Set by the team, e.g. "Motorista moto Talatona". */
  label: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  createdAt: z.string(),
  wallet: z
    .object({
      // The backend sends the domain value in lowercase ("active")
      status: z.string().transform((status) => status.toUpperCase()),
      /** `Decimal` kwanzas in the backend. */
      balance: decimalKwanzasToCents,
    })
    .transform(({ balance, ...wallet }) => ({ ...wallet, balanceCents: balance }))
    .nullable(),
  driver: z
    .object({
      /** AVAILABLE, ON_DELIVERY or OFFLINE. */
      status: z.string(),
      /** Types of the verified vehicles: the ones matching uses. */
      vehicleTypeCodes: z.array(z.string()),
      position: positionSchema.nullable(),
    })
    .nullable(),
});

export const personaListSchema = z.array(personaSchema);

const optionalName = (field: string) =>
  z
    .string()
    .trim()
    .min(2, `O ${field} deve ter pelo menos 2 caracteres.`)
    .max(50, `O ${field} deve ter no máximo 50 caracteres.`)
    .optional();

const optionalCoordinate = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).min(min, message).max(max, message).optional();

/**
 * "Criar persona": the backend fills what is left out (names, 500 000 Kz for a customer, a car in
 * Luanda for a driver). Vehicle and position only exist for drivers and are dropped otherwise.
 */
export const createPersonaFormSchema = z
  .object({
    kind: z.enum(PERSONA_KINDS, { error: "Escolhe cliente ou motorista." }),
    firstName: optionalName("nome"),
    lastName: optionalName("apelido"),
    label: z.string().trim().max(80, "A etiqueta deve ter no máximo 80 caracteres.").optional(),
    initialBalanceAoa: z.coerce
      .number({ error: "Indica o saldo em kwanzas, sem casas decimais." })
      .int("Indica o saldo em kwanzas, sem casas decimais.")
      .min(0, "O saldo não pode ser negativo.")
      .max(10_000_000, "O saldo inicial vai até 10 000 000 Kz.")
      .optional(),
    vehicleTypeCode: z.string().trim().min(1).max(50).optional(),
    lat: optionalCoordinate(-90, 90, "Latitude inválida."),
    lng: optionalCoordinate(-180, 180, "Longitude inválida."),
  })
  .refine(
    (form) => form.kind !== "DRIVER" || (form.lat === undefined) === (form.lng === undefined),
    {
      message: "Indica a latitude e a longitude, ou nenhuma.",
      path: ["lat"],
    },
  )
  .transform(({ kind, lat, lng, vehicleTypeCode, ...rest }) => ({
    kind,
    ...rest,
    ...(kind === "DRIVER" && {
      vehicleTypeCode,
      position: lat !== undefined && lng !== undefined ? { lat, lng } : undefined,
    }),
  }));

/** `GET customer/pricing/catalog` (public): only the vehicle types, for the driver persona. */
export const vehicleTypeOptionsSchema = z
  .object({
    vehicleTypes: z.array(
      z.object({ code: z.string(), name: z.string(), maxCapacityKg: z.number() }),
    ),
  })
  .transform(({ vehicleTypes }) => vehicleTypes);
