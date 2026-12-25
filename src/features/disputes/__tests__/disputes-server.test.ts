// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { envelope, problem } from "@/tests/mocks/envelope";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";
import { mockDisputePayload } from "@/tests/mocks/support-backend";
import { server } from "@/tests/mocks/node";
import { updateDisputeStatus } from "../actions/update-dispute-status";
import { getDispute, listDisputes } from "../queries/dispute-queries";

const OPEN = MOCK_SUPPORT.openDispute;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("listDisputes", () => {
  it("lists the tickets, high priority first, with the limit and the status", async () => {
    let query = "";
    server.events.on("request:start", ({ request }) => {
      query = new URL(request.url).search;
    });

    const all = await listDisputes({});
    expect(query).toBe("?limit=50");
    const resolved = await listDisputes({ status: "RESOLVED" });
    expect(query).toBe("?limit=50&status=RESOLVED");

    expect(all.status === "ok" && all.disputes.map((dispute) => dispute.code)).toEqual([
      OPEN.code,
      MOCK_SUPPORT.resolvedDispute.code,
      MOCK_SUPPORT.inReviewDispute.code,
    ]);
    expect(resolved).toMatchObject({ status: "ok", total: 1 });
  });

  it("refuses an unknown state and reports a failure", async () => {
    expect(await listDisputes({ status: "CLOSED" })).toMatchObject({ status: "invalid" });

    server.use(
      http.get("*/api/v1/admin/disputes", () =>
        problem(403, "FORBIDDEN", "Não tem permissão para aceder a este recurso."),
      ),
    );
    expect(await listDisputes({})).toEqual({
      status: "error",
      message: "Não tem permissão para aceder a este recurso.",
    });
  });
});

describe("getDispute", () => {
  it("reads a ticket, and answers not found for a bad id or a 404", async () => {
    const result = await getDispute(OPEN.id);
    expect(result.status === "ok" && result.dispute.evidence).toHaveLength(1);

    expect(await getDispute("nope")).toEqual({ status: "not-found" });
    expect(await getDispute("0f1e2d3c-0000-4000-8000-0000000000ff")).toEqual({
      status: "not-found",
    });

    server.use(
      http.get("*/api/v1/admin/disputes/:id", () =>
        problem(500, "INTERNAL_ERROR", "Erro interno."),
      ),
    );
    expect(await getDispute(OPEN.id)).toEqual({ status: "error", message: "Erro interno." });
  });
});

describe("updateDisputeStatus", () => {
  it("moves an open ticket to review, then resolves it with the decision", async () => {
    const review = await updateDisputeStatus(OPEN.id, null, form({ status: "IN_REVIEW" }));
    expect(review).toEqual({ data: null, message: `Disputa ${OPEN.code} em análise.` });
    expect(revalidatePath).toHaveBeenCalledWith(`/disputes/${OPEN.id}`);
    expect(revalidatePath).toHaveBeenCalledWith("/disputes");

    const resolve = await updateDisputeStatus(
      OPEN.id,
      null,
      form({ status: "RESOLVED", note: "Reembolso parcial pela caixa." }),
    );
    // The fake ticket was opened on a delivered freight: resolving finishes the service
    expect(resolve.message).toBe(
      `Disputa ${OPEN.code} resolvida. O frete passou a serviço concluído.`,
    );
    const after = await getDispute(OPEN.id);
    expect(after.status === "ok" && after.dispute).toMatchObject({
      status: "RESOLVED",
      resolutionNote: "Reembolso parcial pela caixa.",
      statusHistory: [{ toStatus: "IN_REVIEW" }, { toStatus: "RESOLVED" }],
    });
  });

  it("asks for the decision before calling the backend", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    const result = await updateDisputeStatus(OPEN.id, null, form({ status: "RESOLVED" }));
    const badId = await updateDisputeStatus("../x", null, form({ status: "IN_REVIEW" }));

    expect(result.error?.note).toEqual(["Indica a decisão tomada para resolver o ticket."]);
    expect(badId.error).toBeDefined();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("shows the backend's refusal of a transition", async () => {
    const result = await updateDisputeStatus(
      MOCK_SUPPORT.inReviewDispute.id,
      null,
      form({ status: "IN_REVIEW" }),
    );

    expect(result.error?.general).toEqual(['O ticket já está "Em análise".']);
  });

  it("says when the customer was not told", async () => {
    server.use(
      http.patch("*/api/v1/admin/disputes/:id/status", () =>
        envelope(
          {
            dispute: mockDisputePayload(OPEN.id),
            customerNotified: false,
            freightCompleted: false,
          },
          `Disputa ${OPEN.code} em análise.`,
        ),
      ),
    );

    const result = await updateDisputeStatus(OPEN.id, null, form({ status: "IN_REVIEW" }));

    expect(result.message).toBe(
      `Disputa ${OPEN.code} em análise. O aviso ao cliente não foi enviado.`,
    );
  });
});
