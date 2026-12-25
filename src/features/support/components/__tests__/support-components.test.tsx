import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { SupportConversationView } from "../SupportConversationView";
import { SupportMessageList } from "../SupportMessageList";
import { SupportFilters, SupportQueue } from "../SupportQueue";
import { SupportReplyForm } from "../SupportReplyForm";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const conversation = buildSupportConversation();
const { messages, ...summary } = conversation;

afterEach(() => vi.clearAllMocks());

type ReplyAction = (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;

describe("SupportQueue", () => {
  it("lists each conversation with its state, subject, last message and freight", () => {
    const closed = {
      ...summary,
      id: "closed-id",
      code: "SUP-2026-000103",
      status: "CLOSED",
      statusLabel: "Encerrada",
      priority: "NORMAL",
      freightId: null,
      messagesCount: 1,
      lastMessagePreview: null,
    };
    render(
      <SupportQueue
        result={{ status: "ok", conversations: [summary, closed], total: 2 }}
        filter={{}}
      />,
    );

    expect(screen.getByText("2 conversas.")).toBeInTheDocument();
    const rows = within(screen.getByRole("table", { name: "Fila de suporte" })).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Alta (frete em curso)");
    expect(rows[1]).toHaveTextContent("Frete em curso");
    expect(rows[1]).toHaveTextContent("2 mensagens");
    expect(within(rows[1]!).getByRole("link", { name: summary.code })).toHaveAttribute(
      "href",
      `/support/${summary.id}`,
    );
    expect(within(rows[1]!).getByRole("link", { name: "Ver frete" })).toBeInTheDocument();
    expect(rows[2]).toHaveTextContent("Encerrada");
    expect(rows[2]).toHaveTextContent("1 mensagem");
    expect(rows[2]).not.toHaveTextContent("Alta");
    expect(within(rows[2]!).queryByRole("link", { name: "Ver frete" })).not.toBeInTheDocument();
  });

  it("says when the page shows only the first conversations", () => {
    render(
      <SupportQueue result={{ status: "ok", conversations: [summary], total: 80 }} filter={{}} />,
    );

    expect(screen.getByText("As primeiras 1 de 80 conversas.")).toBeInTheDocument();
  });

  it("explains an empty queue, a bad filter and a failure", () => {
    const { rerender } = render(
      <SupportQueue result={{ status: "ok", conversations: [], total: 0 }} filter={{}} />,
    );
    expect(screen.getByText(/aparecem aqui, em direto/)).toBeInTheDocument();

    rerender(
      <SupportQueue
        result={{ status: "ok", conversations: [], total: 0 }}
        filter={{ status: "OPEN" }}
      />,
    );
    expect(screen.getByText("Nenhuma conversa com este estado.")).toBeInTheDocument();

    rerender(
      <SupportQueue result={{ status: "invalid", message: "Estado desconhecido." }} filter={{}} />,
    );
    expect(screen.getByText("Filtro inválido")).toBeInTheDocument();

    rerender(<SupportQueue result={{ status: "error", message: "API em baixo." }} filter={{}} />);
    expect(screen.getByText("Não foi possível carregar a fila")).toBeInTheDocument();
    expect(screen.getByText("API em baixo.")).toBeInTheDocument();
  });

  it("filters by state through the URL", () => {
    render(<SupportFilters filter={{ status: "IN_PROGRESS" }} />);

    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/support");
    expect(screen.getByRole("link", { name: "Em atendimento" })).toHaveAttribute(
      "href",
      "/support?status=IN_PROGRESS",
    );
  });
});

describe("SupportMessageList", () => {
  it("shows text, photos and the shared location", () => {
    render(
      <SupportMessageList
        label="Mensagens"
        messages={[
          ...messages,
          {
            ...messages[0]!,
            id: "photos",
            text: null,
            photoUrls: ["https://files.example.test/a.jpg", "https://files.example.test/b.jpg"],
          },
        ]}
      />,
    );

    const list = screen.getByRole("list", { name: "Mensagens" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(list).toHaveTextContent("O cliente não atende e estou parado à porta.");
    expect(screen.getByRole("link", { name: "Localização enviada" })).toHaveAttribute(
      "href",
      expect.stringContaining("mlat=-8.8383&mlon=13.2344"),
    );
    expect(screen.getByRole("link", { name: "Abrir fotografia 2" })).toHaveAttribute(
      "href",
      "https://files.example.test/b.jpg",
    );
  });

  it("says when nobody wrote yet", () => {
    render(<SupportMessageList label="Mensagens" messages={[]} emptyDescription="Nada ainda." />);

    expect(screen.getByText("Sem mensagens")).toBeInTheDocument();
    expect(screen.getByText("Nada ainda.")).toBeInTheDocument();
  });
});

describe("SupportReplyForm", () => {
  it("sends the reply and clears it", async () => {
    const user = userEvent.setup();
    const action = vi
      .fn<ReplyAction>()
      .mockResolvedValue({ data: null, message: "Resposta enviada." });
    render(<SupportReplyForm action={action} closed={false} />);

    await user.type(screen.getByLabelText("Resposta"), "Já vamos ver.");
    await user.click(screen.getByRole("button", { name: "Enviar resposta" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Resposta enviada."));
    const sent = action.mock.calls[0]![1];
    expect(sent.get("message")).toBe("Já vamos ver.");
    expect(sent.get("closeConversation")).toBeNull();
    expect(screen.getByLabelText("Resposta")).toHaveValue("");
  });

  it("closes with the reply and keeps a refused one to fix", async () => {
    const user = userEvent.setup();
    const action = vi.fn<ReplyAction>().mockResolvedValue({
      error: { message: ["Demasiado longa."], general: ["Revê os campos."] },
    });
    render(<SupportReplyForm action={action} closed />);

    expect(screen.getByText(/responder volta a abri-la/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Resposta"), "Fim.");
    await user.click(screen.getByLabelText("Encerrar a conversa depois de enviar"));
    await user.click(screen.getByRole("button", { name: "Enviar e encerrar" }));

    expect(await screen.findByText("Demasiado longa.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Revê os campos.");
    expect(action.mock.calls[0]![1].get("closeConversation")).toBe("on");
    expect(screen.getByLabelText("Resposta")).toHaveValue("Fim.");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("SupportConversationView", () => {
  it("shows the context, the messages and the reply", () => {
    render(<SupportConversationView conversation={conversation} />);

    expect(screen.getByText("Prioridade alta")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver a conta" })).toHaveAttribute(
      "href",
      expect.stringContaining(conversation.requesterUserId),
    );
    expect(screen.getByRole("link", { name: "Ver o frete" })).toBeInTheDocument();
    expect(screen.getByText("Ainda não")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: `Mensagens da conversa ${conversation.code}` }),
    ).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Responder na conversa" })).toBeInTheDocument();
  });

  it("shows when a closed conversation was closed and who has it", () => {
    render(
      <SupportConversationView
        conversation={{
          ...conversation,
          status: "CLOSED",
          statusLabel: "Encerrada",
          priority: "NORMAL",
          freightId: null,
          assignedAdminId: "admin-console-1",
          closedAt: "2026-12-24T11:00:00.000Z",
        }}
      />,
    );

    expect(screen.getByText("Encerrada em")).toBeInTheDocument();
    expect(screen.getByText("Sem frete associado")).toBeInTheDocument();
    expect(screen.getByText("Sim, ao suporte")).toBeInTheDocument();
    expect(screen.queryByText("Prioridade alta")).not.toBeInTheDocument();
  });
});
