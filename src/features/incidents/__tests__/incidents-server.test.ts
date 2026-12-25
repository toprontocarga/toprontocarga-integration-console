// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { getIncident, listIncidents } from "../queries/incident-queries";

const EMERGENCY = MOCK_SUPPORT.emergencyIncident;

describe("listIncidents", () => {
  it("lists the incidents and passes the filter as the backend names it", async () => {
    let query = "";
    server.events.on("request:start", ({ request }) => {
      query = new URL(request.url).search;
    });

    const all = await listIncidents({});
    expect(query).toBe("");
    const emergencies = await listIncidents({ emergency: "true", status: "OPEN" });
    expect(query).toBe("?status=OPEN&isEmergency=true");

    expect(all.status === "ok" && all.incidents).toHaveLength(3);
    expect(emergencies.status === "ok" && emergencies.incidents.map((item) => item.code)).toEqual([
      EMERGENCY.code,
    ]);
  });

  it("refuses an unknown filter and reports a failure", async () => {
    expect(await listIncidents({ severity: "CRITICAL" })).toMatchObject({ status: "invalid" });

    server.use(
      http.get("*/api/v1/admin/incidents", () => problem(500, "INTERNAL_ERROR", "Erro interno.")),
    );
    expect(await listIncidents({})).toEqual({ status: "error", message: "Erro interno." });
  });
});

describe("getIncident", () => {
  it("reads an incident, and answers not found for a bad id or a 404", async () => {
    const result = await getIncident(EMERGENCY.id);
    expect(result.status === "ok" && result.incident).toMatchObject({
      isEmergency: true,
      type: "ACCIDENT",
    });

    expect(await getIncident("nope")).toEqual({ status: "not-found" });
    expect(await getIncident("0f1e2d3c-0000-4000-8000-0000000000ff")).toEqual({
      status: "not-found",
    });

    server.use(
      http.get("*/api/v1/admin/incidents/:id", () => problem(503, "UNAVAILABLE", "Em manutenção.")),
    );
    expect(await getIncident(EMERGENCY.id)).toEqual({ status: "error", message: "Em manutenção." });
  });
});
