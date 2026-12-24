import { describe, expect, it } from "vitest";
import { fullName, parseUserSearch } from "@/features/users/utils";

describe("parseUserSearch", () => {
  it("reads a UUID as the user id", () => {
    expect(parseUserSearch(" 0F1E2D3C-0000-4000-8000-000000000001 ")).toEqual({
      userId: "0f1e2d3c-0000-4000-8000-000000000001",
    });
  });

  it("reads anything with @ as an email", () => {
    expect(parseUserSearch("Ana@Teste.ao")).toEqual({ email: "ana@teste.ao" });
  });

  it("reads 6 or more digits as a phone, ignoring spaces, + and dashes", () => {
    expect(parseUserSearch("+244 923-000-111")).toEqual({ phone: "244923000111" });
    expect(parseUserSearch("000111")).toEqual({ phone: "000111" });
  });

  it.each(["ana", "12345", "@", "92 3a"])("refuses %j", (term) => {
    expect(parseUserSearch(term)).toBeNull();
  });
});

describe("fullName", () => {
  it("joins first and last name", () => {
    expect(fullName({ firstName: "Ana", lastName: "Lopes" })).toBe("Ana Lopes");
  });
});
