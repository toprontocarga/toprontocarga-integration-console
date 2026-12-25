// @vitest-environment node
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { getFreight, getFreightChat } from "@/features/freights/queries/get-freight";
import { listFreights } from "@/features/freights/queries/list-freights";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_FREIGHTS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";

const DEV_TOOLS_DISABLED = "A consola de integração não está disponível neste ambiente.";

function watchRequests() {
  const onRequest = vi.fn();
  server.events.on("request:start", onRequest);
  return onRequest;
}

describe("listFreights", () => {
  it("lists the freights with the price in cents", async () => {
    const result = await listFreights({});

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.freights.map((freight) => freight.trackingCode)).toEqual([
      MOCK_FREIGHTS.inTransit.trackingCode,
      MOCK_FREIGHTS.searching.trackingCode,
    ]);
    expect(result.freights[0]).toMatchObject({
      priceCents: 905350,
      status: "in_transit",
      hasOpenIncident: true,
      driver: { name: "Bruno Mendes", status: "ON_DELIVERY" },
    });
    expect(result.freights[1]?.driver).toBeNull();
  });

  it("sends the limit, the status and the account", async () => {
    let query = "";
    server.use(
      http.get("*/api/v1/admin/dev/freights", ({ request }) => {
        query = new URL(request.url).search;
        return Response.json({ message: "", data: [] });
      }),
    );

    await listFreights({ status: "IN_TRANSIT", userId: MOCK_IDS.driver.toUpperCase() });

    expect(query).toBe(`?limit=30&status=in_transit&userId=${MOCK_IDS.driver}`);
  });

  it("filters by the account, as sender or as driver", async () => {
    const result = await listFreights({ userId: MOCK_IDS.driver });

    expect(
      result.status === "ok" && result.freights.map((freight) => freight.trackingCode),
    ).toEqual([MOCK_FREIGHTS.inTransit.trackingCode]);
  });

  it("refuses a malformed account id without calling the backend", async () => {
    const onRequest = watchRequests();

    await expect(listFreights({ userId: "bruno" })).resolves.toEqual({
      status: "invalid",
      message: "O ID da conta tem de ser um UUID.",
    });
    expect(onRequest).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it("reports the backend error", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/freights", () =>
        problem(404, "DEV_TOOLS_DISABLED", DEV_TOOLS_DISABLED),
      ),
    );

    await expect(listFreights({})).resolves.toEqual({
      status: "error",
      message: DEV_TOOLS_DISABLED,
    });
  });
});

describe("getFreight", () => {
  it("opens a freight by its tracking code typed in lowercase, payments in cents", async () => {
    const result = await getFreight(MOCK_FREIGHTS.inTransit.trackingCode.toLowerCase());

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.freight).toMatchObject({
      id: MOCK_FREIGHTS.inTransit.id,
      priceCents: 905350,
      recipientPhone: "+244923000444",
      deliveryCode: { status: "ACTIVE", attempts: 0 },
      vehicle: { plate: "LD-12-34-AB" },
    });
    expect(result.freight.statusHistory.map((entry) => entry.status)).toEqual([
      "searching_driver",
      "driver_assigned",
      "in_transit",
    ]);
    expect(result.freight.payments[0]).toMatchObject({
      status: "hold",
      amountCents: 905350,
      commissionCents: 135803,
      payoutCents: 769547,
    });
  });

  it("opens a freight by its id", async () => {
    const result = await getFreight(MOCK_FREIGHTS.searching.id);

    expect(result.status === "ok" && result.freight.trackingCode).toBe(
      MOCK_FREIGHTS.searching.trackingCode,
    );
  });

  it("answers not found for a freight the backend does not know", async () => {
    await expect(getFreight("TP-20261224-ZZZZZZ")).resolves.toEqual({ status: "not-found" });
  });

  it("answers not found for a malformed reference, without calling the backend", async () => {
    const onRequest = watchRequests();

    await expect(getFreight("../dev/users")).resolves.toEqual({ status: "not-found" });
    expect(onRequest).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it("reports any other backend error", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/freights/:freightRef", () =>
        problem(404, "DEV_TOOLS_DISABLED", DEV_TOOLS_DISABLED),
      ),
    );

    await expect(getFreight(MOCK_FREIGHTS.inTransit.trackingCode)).resolves.toEqual({
      status: "error",
      message: DEV_TOOLS_DISABLED,
    });
  });
});

describe("getFreightChat", () => {
  it("returns the messages and status changes, oldest first", async () => {
    const result = await getFreightChat(MOCK_FREIGHTS.inTransit.id);

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.messages.map((message) => message.type)).toEqual(["system", "text", "location"]);
    expect(result.messages[2]?.location).toEqual({ lat: -8.8147, lng: 13.2302 });
  });

  it("reports the backend error", async () => {
    await expect(getFreightChat("00000000-0000-4000-8000-000000000999")).resolves.toEqual({
      status: "error",
      message: "Frete não encontrado.",
    });
  });
});
