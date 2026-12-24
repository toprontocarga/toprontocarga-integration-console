// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect } from "vitest";
import { totpCodeForStep, totpStepAt, totpStepStartMs } from "../totp";

// RFC 6238 appendix B, SHA-1 seed "12345678901234567890" (last 6 of the 8 digits)
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("totp", () => {
  it.each([
    [59, "287082"],
    [1_111_111_109, "081804"],
    [1_234_567_890, "005924"],
    [2_000_000_000, "279037"],
  ])("matches the RFC 6238 vector at %i s", (seconds, code) => {
    expect(totpCodeForStep(RFC_SECRET, totpStepAt(seconds * 1000))).toBe(code);
  });

  it("maps time to 30 s steps and back", () => {
    expect(totpStepAt(0)).toBe(0);
    expect(totpStepAt(29_999)).toBe(0);
    expect(totpStepAt(30_000)).toBe(1);
    expect(totpStepStartMs(2)).toBe(60_000);
  });
});
