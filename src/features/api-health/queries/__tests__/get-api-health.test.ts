// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/tests/mocks/node";
import { envelope, healthBody, problem } from "@/tests/mocks/handlers";
import { getApiHealth } from "../get-api-health";

beforeEach(() => {
  delete (globalThis as { consoleAdminSession?: unknown }).consoleAdminSession;
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("getApiHealth", () => {
  it("reports the four APIs up and the admin session active", async () => {
    const report = await getApiHealth();

    expect(report.services.map((service) => [service.service, service.status])).toEqual([
      ["customer", "up"],
      ["driver", "up"],
      ["business", "up"],
      ["admin", "up"],
    ]);
    expect(report.services[0]).toMatchObject({ uptimeSeconds: 93_785, error: null });
    expect(report.services[0]!.latencyMs).toEqual(expect.any(Number));
    expect(report.adminSession).toEqual({
      status: "active",
      fullName: "Consola Integração",
      email: "consola@topronto.ao",
      adminRole: "SUPER_ADMIN",
    });
    expect(Date.parse(report.checkedAt)).not.toBeNaN();
  });

  it("reports an API that cannot be reached as down, without affecting the others", async () => {
    server.use(http.get("http://driver-api/api/v1/health", () => HttpResponse.error()));

    const report = await getApiHealth();
    const driver = report.services.find((service) => service.service === "driver");

    expect(driver).toEqual({
      service: "driver",
      status: "down",
      latencyMs: null,
      uptimeSeconds: null,
      error: "Não foi possível contactar a API driver.",
    });
    expect(report.services.filter((service) => service.status === "up")).toHaveLength(3);
  });

  it("reports an API without database as degraded", async () => {
    server.use(http.get("http://business-api/api/v1/health", () => envelope(healthBody("ERROR"))));

    const report = await getApiHealth();
    const business = report.services.find((service) => service.service === "business");

    expect(business).toMatchObject({
      status: "degraded",
      error: "A API responde mas não chega à base de dados.",
    });
  });

  it("shows why the admin session could not start", async () => {
    server.use(
      http.post("*/api/v1/admin/auth/login", () =>
        problem(401, "INVALID_CREDENTIALS", "Email ou palavra-passe incorretos."),
      ),
    );

    const report = await getApiHealth();

    expect(report.adminSession).toEqual({
      status: "error",
      message: "Email ou palavra-passe incorretos.",
    });
    expect(report.services.every((service) => service.status === "up")).toBe(true);
  });
});
