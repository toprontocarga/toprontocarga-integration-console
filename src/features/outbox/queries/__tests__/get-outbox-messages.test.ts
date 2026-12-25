// @vitest-environment node
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { getOutboxMessages } from "@/features/outbox/queries/get-outbox-messages";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

describe("getOutboxMessages", () => {
  it("lists the last messages, newest first, with their codes", async () => {
    const result = await getOutboxMessages({});

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.messages.map((message) => message.code)).toEqual(["482913", "771204", "123456"]);
    expect(Date.parse(result.fetchedAt)).not.toBeNaN();
  });

  it("filters by the end of the phone and by channel, as the backend does", async () => {
    const bySms = await getOutboxMessages({ to: "923000111", channel: "SMS" });
    const byEmail = await getOutboxMessages({ to: "bruno@", channel: "SMS" });

    expect(bySms.status === "ok" && bySms.messages.map((message) => message.id)).toEqual([
      "outbox-signup",
    ]);
    expect(byEmail.status === "ok" && byEmail.messages).toEqual([]);
  });

  it("sends the filter and the limit the backend expects", async () => {
    let query = "";
    server.use(
      http.get("*/api/v1/admin/dev/outbox", ({ request }) => {
        query = new URL(request.url).search;
        return Response.json({ message: "", data: [] });
      }),
    );

    await getOutboxMessages({ to: " +244 923 ", channel: "EMAIL" });
    expect(query).toBe("?to=%2B244+923&channel=EMAIL&limit=50");

    await getOutboxMessages({ channel: "FAX" });
    expect(query).toBe("?limit=50");
  });

  it("refuses a short recipient without calling the backend", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    await expect(getOutboxMessages({ to: "92" })).resolves.toEqual({
      status: "invalid",
      message: "Indica pelo menos 3 caracteres do telefone ou do email.",
    });
    expect(onRequest).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it("reports the backend error, e.g. dev tools turned off", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/outbox", () =>
        problem(
          404,
          "DEV_TOOLS_DISABLED",
          "A consola de integração não está disponível neste ambiente.",
        ),
      ),
    );

    await expect(getOutboxMessages({})).resolves.toEqual({
      status: "error",
      message: "A consola de integração não está disponível neste ambiente.",
    });
  });
});
