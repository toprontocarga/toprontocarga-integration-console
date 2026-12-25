// @vitest-environment node
import { http } from "msw";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";
import { GET } from "../route";

function request(query = "") {
  return new NextRequest(`http://console.test/api/outbox${query}`);
}

describe("GET /api/outbox", () => {
  it("answers the messages for the filter, never cached", async () => {
    const response = await GET(request("?to=482913&channel=SMS"));
    const fromPhone = await GET(request("?to=923000444"));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).messages).toEqual([]);
    const body = await fromPhone.json();
    expect(body.messages.map((message: { code: string }) => message.code)).toEqual(["482913"]);
    expect(typeof body.fetchedAt).toBe("string");
  });

  it("answers 400 for a filter the backend would refuse", async () => {
    const response = await GET(request("?to=92"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      message: "Indica pelo menos 3 caracteres do telefone ou do email.",
    });
  });

  it("answers 502 when the backend fails, with its message", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/outbox", () =>
        problem(
          404,
          "DEV_TOOLS_DISABLED",
          "A consola de integração não está disponível neste ambiente.",
        ),
      ),
    );

    const response = await GET(request());

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "A consola de integração não está disponível neste ambiente.",
    });
  });
});
