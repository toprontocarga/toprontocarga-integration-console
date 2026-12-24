// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { actionFailure, optionalText, validationFailure } from "@/lib/actions/action-result";
import { logger } from "@/lib/logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("validationFailure", () => {
  const schema = z
    .object({ reason: z.string().min(5, "Motivo curto."), decision: z.enum(["APPROVE", "REJECT"]) })
    .refine((body) => body.decision === "APPROVE", { message: "Recusa bloqueada." });

  it("groups the messages per field", () => {
    const parsed = schema.safeParse({ reason: "abc", decision: "APPROVE" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(validationFailure(parsed.error)).toEqual({ error: { reason: ["Motivo curto."] } });
  });

  it("puts errors without a field under general", () => {
    const parsed = schema.safeParse({ reason: "motivo longo", decision: "REJECT" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(validationFailure(parsed.error)).toEqual({ error: { general: ["Recusa bloqueada."] } });
  });
});

describe("actionFailure", () => {
  it("shows the backend message and logs the refusal as a warning", () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});
    const error = new ApiError("O levantamento já foi decidido.", {
      kind: "http",
      service: "admin",
      path: "admin/payments/withdrawals/w-1/approve",
      status: 409,
      code: "WITHDRAWAL_NOT_PENDING",
    });

    expect(actionFailure(error, { action: "approveWithdrawal" })).toEqual({
      error: { general: ["O levantamento já foi decidido."] },
    });
    expect(warn).toHaveBeenCalledWith(
      "Admin action refused by the backend",
      expect.objectContaining({
        action: "approveWithdrawal",
        status: 409,
        code: "WITHDRAWAL_NOT_PENDING",
      }),
    );
  });

  it("hides unexpected errors behind a generic message and logs them", () => {
    const error = vi.spyOn(logger, "error").mockImplementation(() => {});
    const bug = new TypeError("boom");

    expect(actionFailure(bug, { action: "x" })).toEqual({
      error: { general: ["Ocorreu um erro inesperado. Tenta novamente."] },
    });
    expect(error).toHaveBeenCalledWith("Admin action failed unexpectedly", bug, { action: "x" });
  });
});

describe("optionalText", () => {
  it("trims the value and turns blanks into undefined", () => {
    const form = new FormData();
    form.set("reason", "  documento ilegível  ");
    form.set("note", "   ");

    expect(optionalText(form, "reason")).toBe("documento ilegível");
    expect(optionalText(form, "note")).toBeUndefined();
    expect(optionalText(form, "missing")).toBeUndefined();
  });
});
