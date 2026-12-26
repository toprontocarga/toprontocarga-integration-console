import { describe, expect, it } from "vitest";
import { consoleUsersSchema, parseConsoleUsers } from "../console-users";

const HASH_A = `scrypt.${"a".repeat(22)}.${"b".repeat(43)}`;
const HASH_B = `scrypt.${"c".repeat(22)}.${"d".repeat(43)}`;

describe("parseConsoleUsers", () => {
  it("reads user:hash pairs, ignoring spaces and empty entries", () => {
    const { users, errors } = parseConsoleUsers(` equipa-cliente:${HASH_A} , backend:${HASH_B},, `);

    expect(errors).toEqual([]);
    expect(users).toEqual([
      { username: "equipa-cliente", passwordHash: HASH_A },
      { username: "backend", passwordHash: HASH_B },
    ]);
  });

  it("names every bad entry", () => {
    const { users, errors } = parseConsoleUsers(
      `Equipa:${HASH_A},sem-hash,backend:plain,backend:${HASH_A},backend:${HASH_B}`,
    );

    expect(users).toEqual([{ username: "backend", passwordHash: HASH_A }]);
    expect(errors).toHaveLength(4);
    expect(errors[0]).toContain('"Equipa"');
    expect(errors[1]).toContain("sem-hash");
    expect(errors[2]).toContain('Hash inválido para "backend"');
    expect(errors[3]).toContain("duas vezes");
  });

  it("refuses an empty list", () => {
    expect(parseConsoleUsers(" , ").errors).toEqual(["CONSOLE_USERS não tem nenhum utilizador."]);
  });
});

describe("consoleUsersSchema", () => {
  it("turns the variable into the list of users", () => {
    expect(consoleUsersSchema.parse(`backend:${HASH_A}`)).toEqual([
      { username: "backend", passwordHash: HASH_A },
    ]);
  });

  it("fails with the problems found, for the boot error", () => {
    const result = consoleUsersSchema.safeParse("backend:plain");

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain('Hash inválido para "backend"');
  });
});
