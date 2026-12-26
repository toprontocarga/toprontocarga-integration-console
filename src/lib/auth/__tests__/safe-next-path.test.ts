import { describe, expect, it } from "vitest";
import { safeNextPath } from "../safe-next-path";

describe("safeNextPath", () => {
  it("keeps a page of the console, with its query and hash", () => {
    expect(safeNextPath("/personas")).toBe("/personas");
    expect(safeNextPath("/freights/TRC-2026-000001?tab=events#map")).toBe(
      "/freights/TRC-2026-000001?tab=events#map",
    );
  });

  it.each([
    ["missing", undefined],
    ["not text", 42],
    ["empty", ""],
    ["relative", "personas"],
    ["another site", "https://evil.example/"],
    ["protocol-relative", "//evil.example/"],
    ["backslash trick", "/\\evil.example/"],
    ["control character", "/personas\nSet-Cookie: x"],
    ["the login itself", "/login?next=/login"],
    ["an API route", "/api/outbox"],
    ["too long", `/${"a".repeat(600)}`],
  ])("falls back to the overview for %s", (_case, value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});
