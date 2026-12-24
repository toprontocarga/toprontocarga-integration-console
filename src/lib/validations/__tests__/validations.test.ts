import { describe, expect, it } from "vitest";
import { decimalKwanzasToCents, kwanzasToCents } from "@/lib/validations/money";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import { firstParam } from "@/lib/search-params";

describe("money", () => {
  it("turns whole kwanzas into cents", () => {
    expect(kwanzasToCents.parse(250000)).toBe(25_000_000);
    expect(kwanzasToCents.safeParse(10.5).success).toBe(false);
  });

  it("turns decimal kwanzas into cents without float noise", () => {
    expect(decimalKwanzasToCents.parse(15000.5)).toBe(1_500_050);
    expect(decimalKwanzasToCents.parse(0.29)).toBe(29);
  });
});

describe("resourceIdSchema", () => {
  it("accepts backend UUIDs", () => {
    expect(resourceIdSchema.safeParse("0f1e2d3c-0000-4000-8000-000000000001").success).toBe(true);
  });

  it.each(["", "../admin", "id?x=1", "a/b", "x".repeat(65)])("refuses %j", (value) => {
    expect(resourceIdSchema.safeParse(value).success).toBe(false);
  });
});

describe("firstParam", () => {
  it("reads single and repeated search parameters", () => {
    expect(firstParam("a")).toBe("a");
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });
});
