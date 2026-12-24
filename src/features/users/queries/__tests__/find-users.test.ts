// @vitest-environment node
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { findUsers } from "@/features/users/queries/find-users";
import { USER_SEARCH_HINT } from "@/features/users/utils";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

describe("findUsers", () => {
  it("does nothing before a search", async () => {
    await expect(findUsers(undefined)).resolves.toEqual({ status: "idle" });
    await expect(findUsers("   ")).resolves.toEqual({ status: "idle" });
  });

  it("refuses a term the backend would refuse, without calling it", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    await expect(findUsers("ana")).resolves.toEqual({
      status: "invalid",
      term: "ana",
      message: USER_SEARCH_HINT,
    });
    expect(onRequest).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it("finds the account by the end of the phone and converts money to cents", async () => {
    const result = await findUsers("923000111");

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.users).toHaveLength(1);
    const [user] = result.users;
    expect(user?.id).toBe(MOCK_IDS.customer);
    expect(user?.wallet?.balanceCents).toBe(1_500_050);
    expect(user?.wallet?.recentDeposits[0]).toMatchObject({
      reference: "900123456",
      amountCents: 1_000_000,
      status: "PENDING",
    });
    expect(user?.wallet?.recentWithdrawals[0]).toMatchObject({
      amountCents: 300_000,
      feeCents: 10_000,
    });
  });

  it("sends the filter the backend expects", async () => {
    let query = "";
    server.use(
      http.get("*/api/v1/admin/dev/users", ({ request }) => {
        query = new URL(request.url).search;
        return Response.json({ message: "", data: [] });
      }),
    );

    await findUsers("Ana@Teste.ao");

    expect(query).toBe("?email=ana%40teste.ao&limit=10");
  });

  it("reports the backend error, e.g. dev tools turned off", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/users", () =>
        problem(404, "DEV_TOOLS_DISABLED", "As ferramentas de desenvolvimento estão desligadas."),
      ),
    );

    await expect(findUsers("923000111")).resolves.toEqual({
      status: "error",
      term: "923000111",
      message: "As ferramentas de desenvolvimento estão desligadas.",
    });
  });
});
