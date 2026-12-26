// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { authorizeConsoleCall } from "@/lib/auth/console-session";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { ApiError } from "../errors";
import { personaRequest } from "../persona-client";

const statusSchema = z.object({ status: z.string() });

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

describe("personaRequest", () => {
  it("never reaches the backend (nor issues tokens) without a console session", async () => {
    const refused = new ApiError("A tua sessão na consola terminou. Entra de novo.", {
      kind: "unauthenticated",
      service: "driver",
      path: "driver/status",
      status: 401,
    });
    vi.mocked(authorizeConsoleCall).mockRejectedValueOnce(refused);
    let requests = 0;
    const count = () => {
      requests += 1;
    };
    server.events.on("request:start", count);

    try {
      await expect(
        personaRequest({
          personaId: MOCK_PERSONAS.driver.userId,
          as: "driver",
          path: "driver/status",
          method: "POST",
          schema: statusSchema,
        }),
      ).rejects.toBe(refused);
      expect(authorizeConsoleCall).toHaveBeenCalledWith({
        service: "driver",
        path: "driver/status",
        method: "POST",
      });
      expect(requests).toBe(0);
    } finally {
      server.events.removeListener("request:start", count);
    }
  });

  it("calls the driver API as the persona, with a token issued on the server", async () => {
    let auth: string | null = null;
    server.use(
      http.get("http://driver-api/api/v1/driver/status", ({ request }) => {
        auth = request.headers.get("Authorization");
        return HttpResponse.json({ message: "OK", data: { status: "OFFLINE" } });
      }),
    );

    const response = await personaRequest({
      personaId: MOCK_PERSONAS.driver.userId,
      as: "driver",
      path: "driver/status",
      schema: statusSchema,
    });

    expect(response.data).toEqual({ status: "OFFLINE" });
    expect(auth).toMatch(/^Bearer .+\..+\..+$/);
  });

  it("issues new tokens and repeats the call once when the backend refuses the token", async () => {
    const tokens: (string | null)[] = [];
    server.use(
      http.get("http://customer-api/api/v1/customer/ping", ({ request }) => {
        tokens.push(request.headers.get("Authorization"));
        return tokens.length === 1
          ? problem(401, "UNAUTHORIZED", "Sessão expirada.")
          : HttpResponse.json({ message: "OK", data: { status: "ok" } });
      }),
    );

    const response = await personaRequest({
      personaId: MOCK_PERSONAS.customer.userId,
      as: "customer",
      path: "customer/ping",
      schema: statusSchema,
    });

    expect(response.data).toEqual({ status: "ok" });
    expect(tokens).toHaveLength(2);
    expect(tokens[1]).not.toBe(tokens[0]);
  });

  it("gives up after the second refusal", async () => {
    let calls = 0;
    server.use(
      http.get("http://customer-api/api/v1/customer/ping", () => {
        calls += 1;
        return problem(401, "UNAUTHORIZED", "Sessão expirada.");
      }),
    );

    const error = await captureError(
      personaRequest({
        personaId: MOCK_PERSONAS.customer.userId,
        as: "customer",
        path: "customer/ping",
        schema: statusSchema,
      }),
    );

    expect(error).toMatchObject({ kind: "http", status: 401 });
    expect(calls).toBe(2);
  });

  it("refuses a persona of the other kind before calling the route", async () => {
    const error = await captureError(
      personaRequest({
        personaId: MOCK_PERSONAS.customer.userId,
        as: "driver",
        path: "driver/status",
        schema: statusSchema,
      }),
    );

    expect(error).toMatchObject({
      kind: "configuration",
      message: "Esta persona não é de motorista.",
    });
  });

  it("refuses an id that is not a UUID", async () => {
    const error = await captureError(
      personaRequest({
        personaId: "../admin",
        as: "driver",
        path: "driver/status",
        schema: statusSchema,
      }),
    );

    expect(error).toMatchObject({
      kind: "configuration",
      message: "O id da persona tem de ser um UUID.",
    });
  });

  it("passes on the backend's refusal for an account that is not a persona", async () => {
    const error = await captureError(
      personaRequest({
        personaId: "0f1e2d3c-0000-4000-8000-0000000000ff",
        as: "driver",
        path: "driver/status",
        schema: statusSchema,
      }),
    );

    expect(error).toMatchObject({
      status: 404,
      code: "DEV_PERSONA_NOT_FOUND",
      message: "Esta conta não é uma persona de teste da consola.",
    });
  });
});
