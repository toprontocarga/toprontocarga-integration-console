// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect } from "vitest";
import { isAllowedApiUrl } from "../api-url-guard";

describe("isAllowedApiUrl", () => {
  it.each([
    "http://localhost:3005",
    "http://127.0.0.1:3002/api/v1",
    "http://[::1]:3003",
    "http://host.docker.internal:3004",
    "http://admin-api:3005",
    "https://api-admin.hml.toprontocarga.com",
    "https://API-CUSTOMER.HML.TOPRONTOCARGA.COM",
  ])("accepts %s", (url) => {
    expect(isAllowedApiUrl(url)).toBe(true);
  });

  it.each([
    ["production domain", "https://api-admin.toprontocarga.com"],
    ["production apex", "https://toprontocarga.com"],
    ["hml over plain HTTP", "http://api-admin.hml.toprontocarga.com"],
    ["look-alike suffix", "https://api-admin.hml.toprontocarga.com.evil.io"],
    ["look-alike prefix", "https://evilhml.toprontocarga.com"],
    ["any other domain", "https://api.example.com"],
    ["public IP", "http://162.243.77.7:3005"],
    ["other protocol", "ftp://localhost"],
    ["not a URL", "admin-api"],
  ])("rejects %s", (_case, url) => {
    expect(isAllowedApiUrl(url)).toBe(false);
  });
});
