import { ROUTES } from "@/constants/routes";
import { PERSONA_KINDS } from "./schemas/persona.schema";
import type { Persona, PersonaKind } from "./types";

/** `?kind=` of the personas page: anything else lists both kinds. */
export function parsePersonaKind(value: string | undefined): PersonaKind | undefined {
  const kind = value?.trim().toUpperCase();
  return PERSONA_KINDS.find((item) => item === kind);
}

/** The label the team gave, or the name. */
export function personaName(persona: Pick<Persona, "label" | "firstName" | "lastName">): string {
  return persona.label ?? `${persona.firstName} ${persona.lastName}`;
}

export function personasHref(kind?: PersonaKind): string {
  return kind ? `${ROUTES.personas}?kind=${kind}` : ROUTES.personas;
}

/** The simulator where the persona plays its side of the freight. */
export function personaSimulatorHref(persona: Pick<Persona, "userId" | "kind">): string {
  const route = persona.kind === "DRIVER" ? ROUTES.driverSimulator : ROUTES.customerSimulator;
  return `${route}?persona=${encodeURIComponent(persona.userId)}`;
}

/** Option of a persona select: "Motorista Teste 0202 · +244900000202". */
export function personaOption(persona: Persona): { value: string; label: string } {
  const contact = persona.phone ?? persona.email;
  return {
    value: persona.userId,
    label: contact ? `${personaName(persona)} · ${contact}` : personaName(persona),
  };
}
