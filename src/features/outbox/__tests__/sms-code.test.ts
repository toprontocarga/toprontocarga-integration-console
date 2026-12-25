// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_RECIPIENT_PHONE } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { findSmsCode } from "../queries/find-sms-code";
import { latestSmsCode } from "../utils";

const messages = [
  { channel: "EMAIL" as const, code: "771204", createdAt: "2026-12-24T09:45:00.000Z" },
  { channel: "SMS" as const, code: null, createdAt: "2026-12-24T09:44:00.000Z" },
  { channel: "SMS" as const, code: "482913", createdAt: "2026-12-24T09:40:00.000Z" },
  { channel: "SMS" as const, code: "123456", createdAt: "2026-12-24T09:30:00.000Z" },
];

describe("latestSmsCode", () => {
  it("takes the newest SMS with a code", () => {
    expect(latestSmsCode(messages)).toBe("482913");
  });

  it("ignores codes sent before the moment asked, with a minute of slack", () => {
    expect(latestSmsCode(messages, "2026-12-24T09:40:30.000Z")).toBe("482913");
    expect(latestSmsCode(messages, "2026-12-24T09:42:00.000Z")).toBeNull();
    expect(latestSmsCode([], undefined)).toBeNull();
  });
});

describe("findSmsCode", () => {
  it("reads the code from the outbox of the phone", async () => {
    expect(await findSmsCode(MOCK_RECIPIENT_PHONE, "2026-12-24T09:40:00.000Z")).toBe("482913");
    expect(await findSmsCode("+244923000999")).toBeNull();
  });

  it("answers null when the outbox fails, so the code is typed by hand", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/outbox", () => problem(500, "INTERNAL", "Erro interno.")),
    );

    expect(await findSmsCode(MOCK_RECIPIENT_PHONE)).toBeNull();
  });
});
