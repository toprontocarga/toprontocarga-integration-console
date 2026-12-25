import type { GeoPoint } from "@/lib/geo";

/** The plan: the pickup is proposed about 500 m from the target driver. */
export const PICKUP_DISTANCE_M = 500;
/** North-east of the driver: any direction works, a fixed one keeps tests stable. */
export const PICKUP_BEARING_DEGREES = 45;

/** The default drop-off: 3 km south-east of the pickup, a short urban trip. */
export const DROPOFF_DISTANCE_M = 3000;
export const DROPOFF_BEARING_DEGREES = 135;

/** Known places of Luanda to pick as the destination instead of typing coordinates. */
export const DROPOFF_PRESETS: readonly { id: string; label: string; point: GeoPoint }[] = [
  { id: "talatona", label: "Talatona", point: { lat: -8.9167, lng: 13.1833 } },
  { id: "kilamba", label: "Kilamba", point: { lat: -8.9967, lng: 13.27 } },
  { id: "aeroporto", label: "Aeroporto 4 de Fevereiro", point: { lat: -8.8584, lng: 13.2312 } },
  { id: "ilha", label: "Ilha de Luanda", point: { lat: -8.793, lng: 13.2216 } },
];

export const DEFAULT_CARGO_DESCRIPTION = "Encomenda de teste da consola";
export const DEFAULT_WEIGHT_KG = 20;
export const DEFAULT_RECIPIENT_NAME = "Destinatário Teste";
export const PICKUP_STREET = "Recolha simulada pela consola";
export const DROPOFF_STREET = "Entrega simulada pela consola";
export const ADDRESS_REFERENCE = "Ponto de teste da consola";

/** How many of the persona's freights the page lists to follow again. */
export const RECENT_FREIGHTS_SHOWN = 5;
