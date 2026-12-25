// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { replySupportConversation } from "../actions/reply-support";
import { getSupportConversation, listSupportQueue } from "../queries/support-queries";

const OPEN = MOCK_SUPPORT.openConversation;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("listSupportQueue", () => {
  it("lists the queue with high priority first and the total", async () => {
    const result = await listSupportQueue({});

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.conversations.map((conversation) => conversation.code)).toEqual([
      OPEN.code,
      MOCK_SUPPORT.closedConversation.code,
      MOCK_SUPPORT.inProgressConversation.code,
    ]);
    expect(result.total).toBe(3);
    expect(result.conversations[0]).toMatchObject({
      priorityLabel: "Alta (frete em curso)",
      messagesCount: 2,
      lastMessagePreview: "Partilhou a localização atual.",
    });
  });

  it("sends the limit and the status", async () => {
    let query = "";
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("support/conversations")) query = new URL(request.url).search;
    });

    const result = await listSupportQueue({ status: "CLOSED" });

    expect(query).toBe("?limit=50&status=CLOSED");
    expect(result).toMatchObject({ status: "ok", total: 1 });
  });

  it("refuses an unknown status before calling the backend", async () => {
    expect(await listSupportQueue({ status: "PENDING" })).toEqual({
      status: "invalid",
      message: "Estado de conversa desconhecido.",
    });
  });

  it("counts the page when the backend sends no meta, and reports a failure", async () => {
    server.use(
      http.get("*/api/v1/admin/support/conversations", () =>
        Response.json({ message: "OK", data: [] }),
      ),
    );
    expect(await listSupportQueue({})).toEqual({ status: "ok", conversations: [], total: 0 });

    server.use(
      http.get("*/api/v1/admin/support/conversations", () =>
        problem(403, "FORBIDDEN", "Não tem permissão para aceder a este recurso."),
      ),
    );
    expect(await listSupportQueue({})).toEqual({
      status: "error",
      message: "Não tem permissão para aceder a este recurso.",
    });
  });
});

describe("getSupportConversation", () => {
  it("reads a conversation with its messages", async () => {
    const result = await getSupportConversation(OPEN.id);

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.conversation.code).toBe(OPEN.code);
    expect(result.conversation.messages).toHaveLength(2);
  });

  it("answers not found for a malformed id or a 404, and reports other failures", async () => {
    expect(await getSupportConversation("not-an-id")).toEqual({ status: "not-found" });
    expect(await getSupportConversation("0f1e2d3c-0000-4000-8000-0000000000ff")).toEqual({
      status: "not-found",
    });

    server.use(
      http.get("*/api/v1/admin/support/conversations/:id", () =>
        problem(500, "INTERNAL_ERROR", "Erro interno."),
      ),
    );
    expect(await getSupportConversation(OPEN.id)).toEqual({
      status: "error",
      message: "Erro interno.",
    });
  });
});

describe("replySupportConversation", () => {
  it("answers, takes the conversation and refreshes both pages", async () => {
    const result = await replySupportConversation(
      OPEN.id,
      null,
      form({ message: "  Já estamos a ligar ao cliente.  " }),
    );

    expect(result).toEqual({ data: null, message: "Resposta enviada com sucesso." });
    expect(revalidatePath).toHaveBeenCalledWith(`/support/${OPEN.id}`);
    expect(revalidatePath).toHaveBeenCalledWith("/support");
    const after = await getSupportConversation(OPEN.id);
    if (after.status !== "ok") throw new Error("conversation missing");
    expect(after.conversation).toMatchObject({
      status: "IN_PROGRESS",
      assignedAdminId: expect.any(String),
    });
    expect(after.conversation.messages.at(-1)).toMatchObject({
      senderRole: "ADMIN",
      text: "Já estamos a ligar ao cliente.",
    });
  });

  it("closes without text, leaving the backend's closing line", async () => {
    let body: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "POST") body = await request.clone().json();
    });

    await replySupportConversation(OPEN.id, null, form({ closeConversation: "on" }));

    expect(body).toEqual({ closeConversation: true });
    const after = await getSupportConversation(OPEN.id);
    if (after.status !== "ok") throw new Error("conversation missing");
    expect(after.conversation.status).toBe("CLOSED");
    expect(after.conversation.messages.at(-1)?.text).toBe("Conversa encerrada pelo suporte.");
  });

  it("asks for text when not closing, and checks the id, before any call", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    const empty = await replySupportConversation(OPEN.id, null, form({ message: "   " }));
    const badId = await replySupportConversation("../x", null, form({ message: "Olá" }));

    expect(empty.error?.message).toEqual([
      "Escreve a resposta, ou marca para encerrar a conversa.",
    ]);
    expect(badId.error).toBeDefined();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("shows the backend's refusal", async () => {
    const result = await replySupportConversation(
      "0f1e2d3c-0000-4000-8000-0000000000ff",
      null,
      form({ message: "Olá" }),
    );

    expect(result.error?.general).toEqual(["Conversa de suporte não encontrada."]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
