// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { loadResult } from "@/lib/api/load-result";

describe("loadResult", () => {
  it("keeps the data of a read that worked", async () => {
    await expect(loadResult(() => Promise.resolve({ data: [1, 2] }))).resolves.toEqual({
      status: "ok",
      value: [1, 2],
    });
  });

  it("keeps a failure as a value with its message", async () => {
    const error = new ApiError("Sem permissão.", {
      kind: "http",
      service: "admin",
      path: "admin/catalog/coupons",
      status: 403,
    });

    await expect(loadResult(() => Promise.reject(error))).resolves.toEqual({
      status: "error",
      message: "Sem permissão.",
    });
  });
});
