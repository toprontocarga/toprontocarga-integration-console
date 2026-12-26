// @vitest-environment node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TEST_CONSOLE_USER } from "@/tests/fixtures/console-users";
import { isPasswordHash } from "../password-hash-format";
import { DECOY_PASSWORD_HASH, hashPassword, verifyPassword } from "../password-hash";

describe("password hashes", () => {
  it("hashes with a random salt and checks the password back", async () => {
    const first = await hashPassword("toprontocarga@2027");
    const second = await hashPassword("toprontocarga@2027");

    expect(isPasswordHash(first)).toBe(true);
    expect(first).not.toBe(second);
    await expect(verifyPassword("toprontocarga@2027", first)).resolves.toBe(true);
    await expect(verifyPassword("toprontocarga@2028", first)).resolves.toBe(false);
  });

  it("matches the test login in vitest.config.ts", async () => {
    await expect(
      verifyPassword(TEST_CONSOLE_USER.password, TEST_CONSOLE_USER.passwordHash),
    ).resolves.toBe(true);
  });

  it("compares the password as typed, after Unicode normalisation", async () => {
    const hash = await hashPassword("café");

    await expect(verifyPassword("cafe\u0301", hash)).resolves.toBe(true);
    await expect(verifyPassword("Café", hash)).resolves.toBe(false);
  });

  it("never matches a malformed hash or the decoy", async () => {
    await expect(verifyPassword("x", "plain-text")).resolves.toBe(false);
    await expect(verifyPassword("x", "$2b$10$abcdefghijklmnopqrstuv")).resolves.toBe(false);
    expect(isPasswordHash(DECOY_PASSWORD_HASH)).toBe(true);
    await expect(verifyPassword("", DECOY_PASSWORD_HASH)).resolves.toBe(false);
  });

  it("accepts the hashes made by `pnpm hash-password`", async () => {
    const script = path.resolve(__dirname, "../../../../scripts/hash-password.mjs");
    const result = spawnSync(process.execPath, [script], { input: "senha da equipa\n" });

    expect(result.status).toBe(0);
    const hash = result.stdout.toString().trim();
    expect(isPasswordHash(hash)).toBe(true);
    // The trailing newline from the terminal is not part of the password
    await expect(verifyPassword("senha da equipa", hash)).resolves.toBe(true);
  });

  it("makes the script refuse an empty password", () => {
    const script = path.resolve(__dirname, "../../../../scripts/hash-password.mjs");
    const result = spawnSync(process.execPath, [script], { input: "" });

    expect(result.status).toBe(1);
    expect(result.stdout.toString()).toBe("");
  });
});
