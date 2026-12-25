// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_FREIGHTS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { GET } from "../route";

function call(ref: string) {
  return GET(new Request(`http://console.test/api/freights/${ref}/status`), {
    params: Promise.resolve({ ref }),
  });
}

describe("GET /api/freights/:ref/status", () => {
  it("answers only the status and when it changed, never cached", async () => {
    const response = await call(MOCK_FREIGHTS.inTransit.trackingCode);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      status: "in_transit",
      updatedAt: "2026-12-24T09:40:00.000Z",
    });
  });

  it("answers 404 for an unknown freight", async () => {
    const response = await call("TP-20990101-000000");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Frete não encontrado." });
  });

  it("answers 502 when the backend fails", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/freights/:freightRef", () =>
        problem(
          404,
          "DEV_TOOLS_DISABLED",
          "A consola de integração não está disponível neste ambiente.",
        ),
      ),
    );

    const response = await call(MOCK_FREIGHTS.inTransit.id);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "A consola de integração não está disponível neste ambiente.",
    });
  });
});
