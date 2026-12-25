import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OutboxView } from "@/features/outbox";
import { buildOutboxMessage } from "@/tests/fixtures/outbox";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function snapshotResponse(messages: ReturnType<typeof buildOutboxMessage>[]) {
  return new Response(JSON.stringify({ messages, fetchedAt: new Date().toISOString() }), {
    status: 200,
  });
}

const signup = buildOutboxMessage({ id: "signup" });
const recovery = buildOutboxMessage({
  id: "recovery",
  to: "+244923999888",
  content: "ToPronto: o código para recuperar a sua conta é 654321.",
  code: "654321",
});

afterEach(() => vi.restoreAllMocks());

describe("OutboxView", () => {
  it("stops at a refused filter", () => {
    renderWithQuery(
      <OutboxView filter={{}} result={{ status: "invalid", message: "Indica pelo menos 3." }} />,
    );

    expect(screen.getByText("Filtro inválido")).toBeInTheDocument();
    expect(screen.getByText("Indica pelo menos 3.")).toBeInTheDocument();
  });

  it("shows each message with its code ready to copy", () => {
    const email = buildOutboxMessage({
      id: "email",
      channel: "EMAIL",
      to: "ana@teste.ao",
      subject: "Código de verificação",
      content: "Código de verificação: 771204",
      code: "771204",
    });
    const noCode = buildOutboxMessage({
      id: "no-code",
      content: "O seu frete chegou.",
      code: null,
    });
    renderWithQuery(
      <OutboxView
        filter={{}}
        result={{
          status: "ok",
          messages: [email, signup, noCode],
          fetchedAt: new Date().toISOString(),
        }}
      />,
    );

    const emailCard = screen.getByRole("article", { name: "Email para ana@teste.ao" });
    expect(within(emailCard).getByText("Código de verificação", { selector: "p" })).toBeVisible();
    expect(
      within(emailCard).getByRole("button", { name: "Copiar código 771204 de ana@teste.ao" }),
    ).toBeInTheDocument();
    const [, , noCodeCard] = screen.getAllByRole("article");
    expect(within(noCodeCard!).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/mensage(m|ns) nova/)).not.toBeInTheDocument();
  });

  it("marks the messages a later poll brings, until they are marked as seen", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(snapshotResponse([recovery, signup]));
    const user = userEvent.setup();
    renderWithQuery(
      <OutboxView
        filter={{}}
        result={{ status: "ok", messages: [signup], fetchedAt: new Date().toISOString() }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Atualizar agora" }));

    expect(
      await screen.findByText("1 mensagem nova desde que abriste a página."),
    ).toBeInTheDocument();
    const newCard = screen.getByRole("article", { name: "SMS para +244923999888" });
    expect(newCard).toHaveAttribute("data-new", "true");
    expect(within(newCard).getByText("Nova")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "SMS para +244923000111" })).toHaveAttribute(
      "data-new",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "Marcar como vistas" }));
    expect(screen.queryByText(/mensage(m|ns) nova/)).not.toBeInTheDocument();
    expect(newCard).toHaveAttribute("data-new", "false");
  });

  it("keeps the last list when a poll fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "A API admin não respondeu em 10 s." }), {
        status: 502,
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(
      <OutboxView
        filter={{ to: "923" }}
        result={{ status: "ok", messages: [signup], fetchedAt: new Date().toISOString() }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Atualizar agora" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível atualizar: A API admin não respondeu em 10 s. A mostrar a última lista.",
    );
    expect(screen.getByRole("article", { name: "SMS para +244923000111" })).toBeInTheDocument();
  });

  it("explains a first load that failed, and recovers on the next poll", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(snapshotResponse([]));
    renderWithQuery(
      <OutboxView
        filter={{ to: "923" }}
        result={{ status: "error", message: "Backend em baixo." }}
      />,
    );

    expect(screen.getByText("A caixa de saída não respondeu")).toBeInTheDocument();
    expect(screen.getByText("Backend em baixo.")).toBeInTheDocument();
    // The query fetches at once (no first list): the empty state replaces the error
    expect(await screen.findByText("Sem mensagens")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText(/Nenhum SMS ou email corresponde ao filtro/)).toBeInTheDocument(),
    );
  });

  it("tells an empty outbox apart from an empty filter", () => {
    renderWithQuery(
      <OutboxView
        filter={{}}
        result={{ status: "ok", messages: [], fetchedAt: new Date().toISOString() }}
      />,
    );

    expect(screen.getByText(/O backend ainda não enviou SMS nem emails/)).toBeInTheDocument();
  });
});
