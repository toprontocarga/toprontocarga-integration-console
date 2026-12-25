import { describe, expect, it } from "vitest";
import {
  incidentHref,
  incidentQueryString,
  incidentSeverityLabel,
  incidentSeverityVariant,
  incidentStatusLabel,
  incidentStatusVariant,
  incidentTypeLabel,
  parseIncidentFilter,
} from "../utils";

describe("incident utils", () => {
  it("turns the page's filter into the backend's query", () => {
    expect(incidentQueryString({})).toBe("");
    expect(incidentQueryString({ status: "OPEN", severity: "HIGH", emergency: "true" })).toBe(
      "status=OPEN&severity=HIGH&isEmergency=true",
    );
    expect(parseIncidentFilter({ emergency: "false", status: "" })).toEqual({
      success: true,
      filter: { emergency: "false" },
    });
    expect(parseIncidentFilter({ severity: "CRITICAL" })).toMatchObject({
      success: false,
      message: "Filtro de incidentes desconhecido.",
    });
  });

  it("labels and colours the values", () => {
    expect(incidentHref("id-1")).toBe("/incidents/id-1");
    expect(incidentStatusLabel("IN_PROGRESS")).toBe("Em tratamento");
    expect(incidentSeverityLabel("MEDIUM")).toBe("Média");
    expect(incidentTypeLabel("THEFT_ATTEMPT")).toBe("Tentativa de roubo");
    expect(incidentTypeLabel("NEW")).toBe("NEW");
    expect(incidentStatusVariant("RESOLVED")).toBe("success");
    expect(incidentSeverityVariant("HIGH")).toBe("error");
    expect(incidentSeverityVariant("NEW")).toBe("default");
    expect(incidentStatusVariant("NEW")).toBe("default");
  });
});
