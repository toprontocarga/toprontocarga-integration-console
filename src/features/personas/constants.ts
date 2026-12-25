import type { GeoPoint } from "@/lib/geo";
import type { PersonaKind } from "./types";

export const PERSONA_LIST_LIMIT = 50;

export const PERSONA_KIND_LABELS: Readonly<Record<PersonaKind, string>> = {
  CUSTOMER: "Cliente",
  DRIVER: "Motorista",
};

export const PERSONA_KIND_TABS = [
  { id: "all", label: "Todas" },
  { id: "CUSTOMER", label: "Clientes" },
  { id: "DRIVER", label: "Motoristas" },
] as const;

/** Where the backend puts a driver persona when no position is given (Baixa de Luanda). */
export const DEFAULT_DRIVER_POSITION: GeoPoint = { lat: -8.8383, lng: 13.2344 };

/** What the backend gives a persona when the form leaves the balance empty. */
export const DEFAULT_BALANCE_AOA: Readonly<Record<PersonaKind, number>> = {
  CUSTOMER: 500_000,
  DRIVER: 0,
};
