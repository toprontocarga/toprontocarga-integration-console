// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, afterEach } from "vitest";
import { delay, http, HttpResponse } from "msw";
import { z } from "zod";
import { server } from "@/tests/mocks/node";
import { envelope, problem } from "@/tests/mocks/handlers";
import { ApiError } from "../errors";
import { apiRequest, buildApiUrl } from "../http-client";

const itemSchema = z.object({ id: z.string() });

afterEach(() => vi.restoreAllMocks());

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

describe("buildApiUrl", () => {
  it("joins the service origin, the /api/v1 prefix and the path", () => {
    expect(buildApiUrl("admin", "admin/auth/me")).toBe("http://admin-api/api/v1/admin/auth/me");
    expect(buildApiUrl("driver", "/health")).toBe("http://driver-api/api/v1/health");
  });
});

describe("apiRequest", () => {
  it("returns the validated data and message of the envelope", async () => {
    server.use(
      http.get("http://customer-api/api/v1/items/1", () =>
        envelope({ id: "1", extra: true }, "Encontrado."),
      ),
    );

    const response = await apiRequest({ service: "customer", path: "items/1", schema: itemSchema });

    expect(response).toEqual({ data: { id: "1" }, message: "Encontrado.", status: 200 });
  });

  it("sends the JSON body and the bearer token", async () => {
    let received: { auth: string | null; type: string | null; body: unknown } | undefined;
    server.use(
      http.post("http://admin-api/api/v1/items", async ({ request }) => {
        received = {
          auth: request.headers.get("Authorization"),
          type: request.headers.get("Content-Type"),
          body: await request.json(),
        };
        return envelope({ id: "2" });
      }),
    );

    await apiRequest({
      service: "admin",
      path: "items",
      method: "POST",
      body: { name: "x" },
      accessToken: "token-1",
      schema: itemSchema,
    });

    expect(received).toEqual({
      auth: "Bearer token-1",
      type: "application/json",
      body: { name: "x" },
    });
  });

  it("turns a problem+json answer into an http ApiError with the backend message and code", async () => {
    server.use(
      http.get("http://admin-api/api/v1/items/9", () =>
        problem(422, "INVALID_ADMIN_SECOND_FACTOR_CODE", "Código inválido."),
      ),
    );

    const error = await captureError(
      apiRequest({ service: "admin", path: "items/9", schema: itemSchema }),
    );

    expect(error).toMatchObject({
      kind: "http",
      status: 422,
      code: "INVALID_ADMIN_SECOND_FACTOR_CODE",
      message: "Código inválido.",
      service: "admin",
      path: "items/9",
    });
  });

  it("keeps the refused fields of a validation error and says what they are", async () => {
    server.use(
      http.post("http://admin-api/api/v1/items", () =>
        HttpResponse.json(
          {
            status: 400,
            detail: "Validation failed",
            code: "VALIDATION_ERROR",
            errors: [
              { field: "name", message: "O nome deve ter pelo menos 2 caracteres." },
              { field: "documents.0.documentTypeCode", message: "Código inválido." },
            ],
          },
          { status: 400 },
        ),
      ),
    );

    const error = await captureError(
      apiRequest({ service: "admin", path: "items", method: "POST", body: {}, schema: itemSchema }),
    );

    expect(error.message).toBe("O nome deve ter pelo menos 2 caracteres. Código inválido.");
    expect(error.fieldErrors).toEqual([
      { field: "name", message: "O nome deve ter pelo menos 2 caracteres." },
      { field: "documents.0.documentTypeCode", message: "Código inválido." },
    ]);
  });

  it("reads the issues of a domain error as refused fields, keeping its message", async () => {
    server.use(
      http.post("http://admin-api/api/v1/items", () =>
        HttpResponse.json(
          {
            status: 422,
            detail: "A data de fim já passou.",
            code: "COUPON_TERMS_INVALID",
            details: { issues: [{ field: "validUntil", message: "A data de fim já passou." }] },
          },
          { status: 422 },
        ),
      ),
    );

    const error = await captureError(
      apiRequest({ service: "admin", path: "items", method: "POST", body: {}, schema: itemSchema }),
    );

    expect(error).toMatchObject({
      code: "COUPON_TERMS_INVALID",
      message: "A data de fim já passou.",
    });
    expect(error.fieldErrors).toEqual([
      { field: "validUntil", message: "A data de fim já passou." },
    ]);
  });

  it("ignores malformed field errors instead of failing", async () => {
    server.use(
      http.get("http://admin-api/api/v1/items/7", () =>
        HttpResponse.json(
          { detail: "Pedido inválido.", code: "X", errors: "nope", details: { issues: 3 } },
          { status: 400 },
        ),
      ),
    );

    const error = await captureError(
      apiRequest({ service: "admin", path: "items/7", schema: itemSchema }),
    );

    expect(error.message).toBe("Pedido inválido.");
    expect(error.fieldErrors).toEqual([]);
  });

  it("uses a generic message when the error body is not problem+json", async () => {
    server.use(
      http.get(
        "http://business-api/api/v1/items",
        () => new HttpResponse("Bad gateway", { status: 502 }),
      ),
    );

    const error = await captureError(
      apiRequest({ service: "business", path: "items", schema: itemSchema }),
    );

    expect(error).toMatchObject({ kind: "http", status: 502, code: undefined });
    expect(error.message).toBe("A API business respondeu com o erro 502.");
  });

  it("rejects an answer that breaks the contract", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.get("http://driver-api/api/v1/items", () => envelope({ id: 42 })));

    const error = await captureError(
      apiRequest({ service: "driver", path: "items", schema: itemSchema }),
    );

    expect(error).toMatchObject({ kind: "invalid-response", status: 200 });
    expect(error.message).toBe("A API driver devolveu uma resposta inesperada.");
  });

  it("reads a body without envelope when asked, with its message", async () => {
    server.use(
      http.post("http://driver-api/api/v1/steps/1", () =>
        HttpResponse.json({ success: true, message: "Viagem iniciada.", id: "1" }),
      ),
    );

    const response = await apiRequest({
      service: "driver",
      path: "steps/1",
      method: "POST",
      schema: itemSchema,
      envelope: false,
    });

    expect(response).toEqual({ data: { id: "1" }, message: "Viagem iniciada.", status: 200 });
  });

  it("sends multipart form data without forcing a JSON content type", async () => {
    let received: { type: string | null; name: unknown; photo: unknown } | undefined;
    server.use(
      http.post("http://driver-api/api/v1/proofs", async ({ request }) => {
        const form = await request.formData();
        const photo = form.get("photo");
        received = {
          type: request.headers.get("Content-Type"),
          name: form.get("recipientName"),
          photo: photo instanceof File ? photo.name : photo,
        };
        return envelope({ id: "3" });
      }),
    );
    const form = new FormData();
    form.append("recipientName", "Carlos Dias");
    form.append("photo", new Blob(["png"], { type: "image/png" }), "prova.png");

    await apiRequest({
      service: "driver",
      path: "proofs",
      method: "POST",
      formData: form,
      body: { ignored: true },
      schema: itemSchema,
    });

    expect(received?.type).toMatch(/^multipart\/form-data; boundary=/);
    expect(received).toMatchObject({ name: "Carlos Dias", photo: "prova.png" });
  });

  it("rejects a body without envelope that breaks the contract", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post("http://driver-api/api/v1/steps/2", () => HttpResponse.json({ ok: 1 })));

    const error = await captureError(
      apiRequest({
        service: "driver",
        path: "steps/2",
        method: "POST",
        schema: itemSchema,
        envelope: false,
      }),
    );

    expect(error).toMatchObject({ kind: "invalid-response", status: 200 });
  });

  it("reports an unreachable API as a network error", async () => {
    server.use(http.get("http://driver-api/api/v1/items", () => HttpResponse.error()));

    const error = await captureError(
      apiRequest({ service: "driver", path: "items", schema: itemSchema }),
    );

    expect(error).toMatchObject({
      kind: "network",
      message: "Não foi possível contactar a API driver.",
    });
  });

  it("gives up after the timeout", async () => {
    server.use(
      http.get("http://customer-api/api/v1/slow", async () => {
        await delay("infinite");
        return envelope({ id: "never" });
      }),
    );

    const error = await captureError(
      apiRequest({ service: "customer", path: "slow", schema: itemSchema, timeoutMs: 50 }),
    );

    expect(error).toMatchObject({ kind: "timeout" });
  });
});
