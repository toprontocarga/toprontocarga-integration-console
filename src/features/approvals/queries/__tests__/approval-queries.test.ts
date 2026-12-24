// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { getApprovalQueues } from "@/features/approvals/queries/get-approval-queues";
import { getDriverKycCandidates } from "@/features/approvals/queries/get-driver-kyc-candidates";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

describe("getApprovalQueues", () => {
  it("loads every queue, with withdrawal amounts in cents", async () => {
    const queues = await getApprovalQueues();

    expect(queues.customerKyc).toMatchObject({
      status: "ok",
      items: [{ userId: MOCK_IDS.customer }],
    });
    expect(queues.vehicles).toMatchObject({ status: "ok", items: [{ plate: "LD-12-34-AB" }] });
    expect(queues.companies).toMatchObject({
      status: "ok",
      items: [{ company: { name: "Transportes Kianda" } }],
    });
    expect(queues.flaggedDriverDocuments).toMatchObject({
      status: "ok",
      items: [{ userId: MOCK_IDS.duplicateDriver }],
    });
    expect(queues.withdrawals).toMatchObject({
      status: "ok",
      items: [{ amountCents: 25_000_000, feeCents: 50_000, totalDebitCents: 25_050_000 }],
    });
  });

  it("keeps the other queues when one fails", async () => {
    server.use(
      http.get("*/api/v1/admin/companies/pending", () =>
        problem(403, "FORBIDDEN", "Sem permissão para ver empresas."),
      ),
    );

    const queues = await getApprovalQueues();

    expect(queues.companies).toEqual({
      status: "error",
      message: "Sem permissão para ver empresas.",
    });
    expect(queues.customerKyc.status).toBe("ok");
  });
});

describe("getDriverKycCandidates", () => {
  it("keeps only drivers, each with its ID card check", async () => {
    const result = await getDriverKycCandidates("923000333");

    expect(result.search.status).toBe("ok");
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]?.user.id).toBe(MOCK_IDS.duplicateDriver);
    expect(result.candidates[0]?.uniqueness).toMatchObject({
      status: "ok",
      value: { isDuplicate: true },
    });
  });

  it("drops customers found by the search", async () => {
    const result = await getDriverKycCandidates("923000111");
    expect(result.candidates).toEqual([]);
  });

  it("shows the driver even when the ID card check fails", async () => {
    server.use(
      http.get("*/api/v1/admin/drivers/:id/kyc/uniqueness", () =>
        problem(500, "INTERNAL_ERROR", "Falha interna."),
      ),
    );

    const result = await getDriverKycCandidates(MOCK_IDS.driver);

    expect(result.candidates[0]?.uniqueness).toEqual({
      status: "error",
      message: "Falha interna.",
    });
  });

  it("passes the search state through without candidates", async () => {
    await expect(getDriverKycCandidates(undefined)).resolves.toEqual({
      search: { status: "idle" },
      candidates: [],
    });
  });
});
