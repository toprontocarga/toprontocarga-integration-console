// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, afterEach } from "vitest";

/**
 * `env` is validated when the module loads, so each case imports a fresh copy. The module is
 * returned rather than `env`: resolving a promise with the env proxy would read `env.then`.
 * The valid base values come from `test.env` in vitest.config.ts.
 */
const loadEnvModule = () => {
  vi.resetModules();
  return import("../env");
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("env", () => {
  it("keeps only the origin of the API URLs and normalises the credentials", async () => {
    vi.stubEnv("ADMIN_API_URL", "https://api-admin.hml.toprontocarga.com/api/v1/");
    vi.stubEnv("CONSOLE_ADMIN_EMAIL", "Consola@Topronto.AO");
    vi.stubEnv("CONSOLE_ADMIN_TOTP_SECRET", "gezd gnbv gy3t qojq gezd gnbv gy3t qojq");

    const { env } = await loadEnvModule();

    expect(env.ADMIN_API_URL).toBe("https://api-admin.hml.toprontocarga.com");
    expect(env.CONSOLE_ADMIN_EMAIL).toBe("consola@topronto.ao");
    expect(env.CONSOLE_ADMIN_TOTP_SECRET).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  });

  it("applies the defaults when optional variables are unset or empty", async () => {
    vi.stubEnv("API_MOCKING", "");
    vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT_LABEL", undefined);

    const { env } = await loadEnvModule();

    expect(env.API_MOCKING).toBe("disabled");
    expect(env.NEXT_PUBLIC_ENVIRONMENT_LABEL).toBe("LOCAL");
  });

  it("links the hml API reference unless a docs URL is set", async () => {
    vi.stubEnv("DRIVER_API_DOCS_URL", "http://localhost:3003/reference");

    const { env } = await loadEnvModule();

    expect(env.CUSTOMER_API_DOCS_URL).toBe("https://api-customer.hml.toprontocarga.com/reference");
    expect(env.ADMIN_API_DOCS_URL).toBe("https://api-admin.hml.toprontocarga.com/reference");
    expect(env.DRIVER_API_DOCS_URL).toBe("http://localhost:3003/reference");
  });

  it("refuses a docs URL a browser cannot open", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("BUSINESS_API_DOCS_URL", "ftp://api-business.hml.toprontocarga.com/reference");

    await expect(loadEnvModule()).rejects.toThrow("Invalid environment variables");
  });

  it("refuses to start when an API URL points to production", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("CUSTOMER_API_URL", "https://api-customer.toprontocarga.com");

    await expect(loadEnvModule()).rejects.toThrow("Invalid environment variables");
    expect(JSON.stringify(consoleError.mock.calls)).toContain("nunca aponta para produção");
  });

  it.each([
    ["a missing secret", "CONSOLE_ADMIN_PASSWORD", undefined],
    ["a short password", "CONSOLE_ADMIN_PASSWORD", "curta"],
    ["a TOTP secret that is not base32", "CONSOLE_ADMIN_TOTP_SECRET", "not-base32!"],
    ["a TOTP secret under 128 bits", "CONSOLE_ADMIN_TOTP_SECRET", "JBSWY3DPEHPK3PXP"],
  ])("refuses to start with %s", async (_case, name, value) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv(name, value);

    await expect(loadEnvModule()).rejects.toThrow("Invalid environment variables");
  });
});
