// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listSupportQueue, type SupportEventSink } from "@/features/support";
import { logger } from "@/lib/logger";
import { buildPersona } from "@/tests/fixtures/persona";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { createMockSupportSource } from "@/tests/mocks/support-backend";
import { writeToSupport } from "../actions/driver-support";
import { getDriverSimulation } from "../queries/get-driver-simulation";
import { getDriverSupport } from "../queries/get-driver-support";

const DRIVER = MOCK_PERSONAS.driver.userId;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

/** Listens as the console's hub would, to see what the gateway pushes. */
function listen() {
  const sink: SupportEventSink = { event: vi.fn(), status: vi.fn() };
  const source = createMockSupportSource(sink);
  return { sink, close: () => source.close() };
}

let listener: ReturnType<typeof listen>;

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
  listener = listen();
});

afterEach(() => listener.close());

describe("driver support", () => {
  it("starts with no conversation, and the simulation carries it", async () => {
    expect(await getDriverSupport(DRIVER)).toEqual({ status: "ok", conversation: null });
    expect((await getDriverSimulation(buildPersona())).support).toEqual({
      status: "ok",
      conversation: null,
    });
  });

  it("opens a conversation that reaches the console's queue live", async () => {
    const result = await writeToSupport(
      DRIVER,
      null,
      null,
      form({ topic: "PAYMENTS_EARNINGS", message: "Não recebi os ganhos de ontem." }),
    );

    expect(result).toEqual({
      data: null,
      message: "Conversa de suporte aberta com sucesso. A nossa equipa irá responder em breve.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/simulators/driver");
    expect(listener.sink.event).toHaveBeenCalledWith({
      type: "queue_new",
      conversation: expect.objectContaining({ topic: "PAYMENTS_EARNINGS", status: "OPEN" }),
    });
    const support = await getDriverSupport(DRIVER);
    expect(support.status === "ok" && support.conversation?.messages[0]?.text).toBe(
      "Não recebi os ganhos de ontem.",
    );
    const queue = await listSupportQueue({ status: "OPEN" });
    expect(queue.status === "ok" && queue.conversations).toHaveLength(2);
  });

  it("writes in the open conversation, which the console hears as a message", async () => {
    await writeToSupport(DRIVER, null, null, form({ message: "Primeira mensagem." }));
    const support = await getDriverSupport(DRIVER);
    if (support.status !== "ok" || !support.conversation) throw new Error("no conversation");
    const { id } = support.conversation;
    let body: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "POST") body = await request.clone().json();
    });

    const result = await writeToSupport(DRIVER, id, null, form({ message: "Ainda à espera." }));

    expect(result.message).toBe("Mensagem enviada ao suporte.");
    expect(body).toEqual({ message: "Ainda à espera." });
    expect(listener.sink.event).toHaveBeenLastCalledWith({
      type: "message",
      payload: expect.objectContaining({
        conversationId: id,
        recipientUserId: DRIVER,
        message: expect.objectContaining({ senderRole: "DRIVER", text: "Ainda à espera." }),
      }),
    });
  });

  it("checks the ids and the message before any call", async () => {
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    const empty = await writeToSupport(DRIVER, null, null, form({ message: "  " }));
    const badPersona = await writeToSupport("../x", null, null, form({ message: "Olá" }));
    const badConversation = await writeToSupport(DRIVER, "a/b", null, form({ message: "Olá" }));
    const badTopic = await writeToSupport(
      DRIVER,
      null,
      null,
      form({ topic: "SAFETY_OR_ACCIDENT", message: "Olá" }),
    );

    expect(empty.error?.message).toBeDefined();
    expect(badPersona.error).toBeDefined();
    expect(badConversation.error).toBeDefined();
    expect(badTopic.error?.topic).toBeDefined();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("reports the driver API's refusal and a failing read", async () => {
    const refused = await writeToSupport(
      DRIVER,
      "0f1e2d3c-0000-4000-8000-0000000000ff",
      null,
      form({ message: "Olá" }),
    );
    expect(refused.error?.general).toEqual(["Conversa de suporte não encontrada."]);

    server.use(
      http.get("*/api/v1/driver/support/conversations", () =>
        problem(503, "SERVICE_UNAVAILABLE", "API em manutenção."),
      ),
    );
    expect(await getDriverSupport(DRIVER)).toEqual({
      status: "error",
      message: "API em manutenção.",
    });
  });
});
