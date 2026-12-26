import { describe, expect, it } from "vitest";
import { clientAddress } from "../client-address";

describe("clientAddress", () => {
  it("takes the first X-Forwarded-For entry (set by Caddy)", () => {
    expect(clientAddress(new Headers({ "x-forwarded-for": "41.63.1.2, 172.18.0.5" }))).toBe(
      "41.63.1.2",
    );
  });

  it("falls back to X-Real-IP, then to local work", () => {
    expect(clientAddress(new Headers({ "x-real-ip": " 41.63.1.3 " }))).toBe("41.63.1.3");
    expect(clientAddress(new Headers())).toBe("local");
  });
});
