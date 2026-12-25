// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, afterEach } from "vitest";

/** `env` is validated when its module loads, so each case loads a fresh copy of the query. */
const loadQuery = async () => {
  vi.resetModules();
  const { getApiDocsLinks } = await import("../get-api-docs-links");
  return getApiDocsLinks;
};

afterEach(() => vi.unstubAllEnvs());

describe("getApiDocsLinks", () => {
  it("links the hml API reference of the four APIs by default", async () => {
    const getApiDocsLinks = await loadQuery();

    expect(getApiDocsLinks()).toEqual([
      {
        id: "customer",
        name: "Customer API",
        usedBy: "App do cliente",
        url: "https://api-customer.hml.toprontocarga.com/reference",
      },
      {
        id: "driver",
        name: "Driver API",
        usedBy: "App do motorista",
        url: "https://api-driver.hml.toprontocarga.com/reference",
      },
      {
        id: "business",
        name: "Business API",
        usedBy: "Contas de empresa",
        url: "https://api-business.hml.toprontocarga.com/reference",
      },
      {
        id: "admin",
        name: "Admin API",
        usedBy: "Backoffice (a consola usa-a por trás)",
        url: "https://api-admin.hml.toprontocarga.com/reference",
      },
    ]);
  });

  it("uses the configured pages when the variables are set", async () => {
    vi.stubEnv("DRIVER_API_DOCS_URL", "http://localhost:3003/reference");
    const getApiDocsLinks = await loadQuery();

    const links = getApiDocsLinks();

    expect(links.find((link) => link.id === "driver")?.url).toBe("http://localhost:3003/reference");
    expect(links.find((link) => link.id === "customer")?.url).toBe(
      "https://api-customer.hml.toprontocarga.com/reference",
    );
  });

  it("keeps the hml pages when env validation is skipped (next build)", async () => {
    vi.stubEnv("SKIP_ENV_VALIDATION", "true");
    vi.stubEnv("ADMIN_API_DOCS_URL", undefined);
    const getApiDocsLinks = await loadQuery();

    expect(getApiDocsLinks().find((link) => link.id === "admin")?.url).toBe(
      "https://api-admin.hml.toprontocarga.com/reference",
    );
  });
});
