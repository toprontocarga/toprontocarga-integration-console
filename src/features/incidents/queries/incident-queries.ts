import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { incidentDataSchema, incidentListDataSchema } from "../schemas/incident.schema";
import type { IncidentListResult, IncidentLookupResult } from "../types";
import { incidentQueryString, parseIncidentFilter } from "../utils";

const incidentIdSchema = z.uuid();

/** Incidents the drivers reported (`GET admin/incidents`, UC-ADM-16), with the page's filter. */
export async function listIncidents(input: {
  status?: string | undefined;
  severity?: string | undefined;
  emergency?: string | undefined;
}): Promise<IncidentListResult> {
  const parsed = parseIncidentFilter(input);
  if (!parsed.success) return { status: "invalid", message: parsed.message };

  const query = incidentQueryString(parsed.filter);
  try {
    const { data } = await adminRequest({
      path: query ? `admin/incidents?${query}` : "admin/incidents",
      schema: incidentListDataSchema,
    });
    return { status: "ok", incidents: data.incidents };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** One incident with its photos (`GET admin/incidents/:id`). */
export async function getIncident(id: string): Promise<IncidentLookupResult> {
  const incidentId = incidentIdSchema.safeParse(id);
  if (!incidentId.success) return { status: "not-found" };

  try {
    const { data } = await adminRequest({
      path: `admin/incidents/${encodeURIComponent(incidentId.data)}`,
      schema: incidentDataSchema,
    });
    return { status: "ok", incident: data.incident };
  } catch (error) {
    if (isApiError(error) && error.status === 404) return { status: "not-found" };
    return { status: "error", message: getErrorMessage(error) };
  }
}
