import { describe, it, expect, vi, afterEach } from "vitest";
import { logger } from "../logger";

afterEach(() => vi.restoreAllMocks());

describe("logger", () => {
  it("writes errors as one structured entry with the serialised error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = Object.assign(new Error("boom"), { digest: "abc123" });

    logger.error("Something failed", error, { scope: "test" });

    const entry = spy.mock.calls[0]![0] as Record<string, unknown>;
    expect(entry).toMatchObject({ level: "error", message: "Something failed", scope: "test" });
    expect(entry.error).toMatchObject({ name: "Error", message: "boom", digest: "abc123" });
    expect(typeof entry.timestamp).toBe("string");
  });

  it("accepts non-Error thrown values", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    logger.error("String thrown", "oops");

    expect((spy.mock.calls[0]![0] as { error: unknown }).error).toEqual({ value: "oops" });
  });

  it("routes warnings to console.warn", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    logger.warn("Careful");
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ level: "warn", message: "Careful" }),
    );
  });
});
