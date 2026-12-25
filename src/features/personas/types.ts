import type { z } from "zod";
import type {
  createPersonaFormSchema,
  PERSONA_KINDS,
  personaSchema,
  vehicleTypeOptionsSchema,
} from "./schemas/persona.schema";

export type Persona = z.infer<typeof personaSchema>;
export type PersonaKind = (typeof PERSONA_KINDS)[number];
export type CreatePersonaInput = z.infer<typeof createPersonaFormSchema>;
export type VehicleTypeOption = z.infer<typeof vehicleTypeOptionsSchema>[number];

export type PersonaListResult =
  { status: "ok"; personas: Persona[] } | { status: "error"; message: string };
