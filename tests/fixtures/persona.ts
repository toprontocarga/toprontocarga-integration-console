import { personaSchema } from "@/features/personas/schemas/persona.schema";
import type { Persona } from "@/features/personas/types";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";

/**
 * A persona as the console parses `GET admin/dev/personas`: the seeded driver on a motorbike by
 * default, or the seeded customer with `kind: "CUSTOMER"`. Raw fields (decimal kwanzas) override.
 */
export function buildPersona(overrides: Record<string, unknown> = {}): Persona {
  const kind = overrides.kind === "CUSTOMER" ? "CUSTOMER" : "DRIVER";
  const base =
    kind === "DRIVER"
      ? {
          userId: MOCK_PERSONAS.driver.userId,
          kind,
          label: "Motorista moto da consola",
          firstName: "Duarte",
          lastName: "Persona",
          phone: MOCK_PERSONAS.driver.phone,
          email: "persona.000151@personas.topronto.test",
          createdAt: "2026-12-24T09:31:00.000Z",
          wallet: { status: "active", balance: 0 },
          driver: {
            status: "OFFLINE",
            vehicleTypeCodes: ["moto"],
            position: { lat: -8.8383, lng: 13.2344 },
          },
        }
      : {
          userId: MOCK_PERSONAS.customer.userId,
          kind,
          label: "Cliente da consola",
          firstName: "Paula",
          lastName: "Persona",
          phone: MOCK_PERSONAS.customer.phone,
          email: "persona.000150@personas.topronto.test",
          createdAt: "2026-12-24T09:30:00.000Z",
          wallet: { status: "active", balance: 500000 },
          driver: null,
        };
  return personaSchema.parse({ ...base, ...overrides });
}
