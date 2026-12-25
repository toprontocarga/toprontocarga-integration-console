// @vitest-environment node
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { getUser } from "@/features/users/queries/get-user";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

describe("getUser", () => {
  it("opens the account with its driver profile, vehicles and companies", async () => {
    const result = await getUser(MOCK_IDS.driver);

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.user).toMatchObject({
      firstName: "Bruno",
      phoneVerifiedAt: "2026-12-24T09:30:00.000Z",
      companies: [],
      driver: {
        status: "OFFLINE",
        position: null,
        vehicles: [{ plate: "LD-12-34-AB", verified: false, capacityKg: 1500 }],
      },
    });
  });

  it("uppercases the wallet status the backend sends in lowercase", async () => {
    const result = await getUser(MOCK_IDS.customer);

    expect(result.status === "ok" && result.user.wallet?.status).toBe("ACTIVE");
  });

  it("asks for the lowercased id, one account only", async () => {
    let query = "";
    server.use(
      http.get("*/api/v1/admin/dev/users", ({ request }) => {
        query = new URL(request.url).search;
        return Response.json({ message: "", data: [] });
      }),
    );

    await expect(getUser(MOCK_IDS.customer.toUpperCase())).resolves.toEqual({
      status: "not-found",
    });
    expect(query).toBe(`?userId=${MOCK_IDS.customer}&limit=1`);
  });

  it("answers not found for an id that is not a UUID, without calling the backend", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    await expect(getUser("../admin")).resolves.toEqual({ status: "not-found" });
    expect(onRequest).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it("reports the backend error", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/users", () =>
        problem(
          404,
          "DEV_TOOLS_DISABLED",
          "A consola de integração não está disponível neste ambiente.",
        ),
      ),
    );

    await expect(getUser(MOCK_IDS.customer)).resolves.toEqual({
      status: "error",
      message: "A consola de integração não está disponível neste ambiente.",
    });
  });
});
