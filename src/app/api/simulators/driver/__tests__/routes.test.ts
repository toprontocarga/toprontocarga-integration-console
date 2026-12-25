// @vitest-environment node
import { http } from "msw";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { POST as postLocation } from "../location/route";
import { GET as getOffers } from "../offers/route";

const DRIVER = MOCK_PERSONAS.driver.userId;

function offersRequest(query: string) {
  return new NextRequest(`http://console.test/api/simulators/driver/offers${query}`);
}

function locationRequest(body: unknown) {
  return new Request("http://console.test/api/simulators/driver/location", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("GET /api/simulators/driver/offers", () => {
  it("answers the persona's offers, never cached and without any token", async () => {
    const response = await getOffers(offersRequest(`?persona=${DRIVER}`));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toEqual({ offers: [], fetchedAt: expect.any(String) });
    expect(JSON.stringify(body)).not.toMatch(/token/i);
  });

  it("answers 400 without a persona id", async () => {
    const response = await getOffers(offersRequest("?persona=abc"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: "Escolhe uma persona de motorista." });
  });

  it("answers 502 with the backend's message", async () => {
    const response = await getOffers(
      offersRequest("?persona=0f1e2d3c-0000-4000-8000-0000000000ff"),
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "Esta conta não é uma persona de teste da consola.",
    });
  });
});

describe("POST /api/simulators/driver/location", () => {
  it("sends the point as the persona", async () => {
    const response = await postLocation(
      locationRequest({ personaId: DRIVER, lat: -8.84, lng: 13.24 }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      position: { lat: -8.84, lng: 13.24 },
      updatedAt: expect.any(String),
    });
  });

  it.each([
    ["not JSON", "{"],
    ["a bad persona id", { personaId: "abc", lat: -8.84, lng: 13.24 }],
    ["a latitude out of range", { personaId: DRIVER, lat: -98, lng: 13.24 }],
  ])("answers 400 for %s", async (_case, body) => {
    const response = await postLocation(locationRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: "Ponto de GPS inválido." });
  });

  it("answers 422 when the backend refuses the point and 502 when it fails", async () => {
    server.use(
      http.patch("*/api/v1/driver/location", () =>
        problem(400, "VALIDATION_ERROR", "Coordenadas inválidas."),
      ),
    );
    const refused = await postLocation(
      locationRequest({ personaId: DRIVER, lat: -8.84, lng: 13.24 }),
    );
    expect(refused.status).toBe(422);

    server.use(
      http.patch("*/api/v1/driver/location", () => problem(500, "INTERNAL", "Erro interno.")),
    );
    const failed = await postLocation(
      locationRequest({ personaId: DRIVER, lat: -8.84, lng: 13.24 }),
    );
    expect(failed.status).toBe(502);
    expect(await failed.json()).toEqual({ message: "Erro interno." });
  });
});
