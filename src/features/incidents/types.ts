import type { z } from "zod";
import type { incidentFilterSchema, incidentSchema } from "./schemas/incident.schema";

export type Incident = z.infer<typeof incidentSchema>;

/** Filter of the incidents page (`?status=&severity=&emergency=`). */
export type IncidentFilter = z.infer<typeof incidentFilterSchema>;

export type IncidentListResult =
  | { status: "ok"; incidents: Incident[] }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export type IncidentLookupResult =
  | { status: "ok"; incident: Incident }
  | { status: "not-found" }
  | { status: "error"; message: string };
