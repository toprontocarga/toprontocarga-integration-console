import { z } from "zod";
import { INCIDENT_SEVERITY_IDS, INCIDENT_STATUS_IDS } from "../constants";

// Shapes of `admin/incidents` (UC-ADM-16). These routes answer `{ message, incidents }` and
// `{ message, incident }` without `data`, so the backend's response interceptor wraps the whole
// object: `data` holds the message and the list.

export const incidentSchema = z.object({
  id: z.string(),
  /** INC-… */
  code: z.string(),
  freightId: z.string(),
  driverId: z.string(),
  type: z.string(),
  severity: z.string(),
  description: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  status: z.string(),
  freightStatusAtOpening: z.string(),
  isEmergency: z.boolean(),
  photos: z.array(z.object({ id: z.string().optional(), photoUrl: z.string() })),
  assignedAdminId: z.string().nullish(),
  resolutionSummary: z.string().nullish(),
  resolvedAt: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const incidentListDataSchema = z.object({ incidents: z.array(incidentSchema) });

export const incidentDataSchema = z.object({ incident: incidentSchema });

export const incidentFilterSchema = z.object({
  status: z.enum(INCIDENT_STATUS_IDS).optional(),
  severity: z.enum(INCIDENT_SEVERITY_IDS).optional(),
  emergency: z.enum(["true", "false"]).optional(),
});
