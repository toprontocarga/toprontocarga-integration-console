import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildPersona } from "@/tests/fixtures/persona";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { DriverSupportForm } from "../DriverSupportForm";
import { DriverSupportPanel } from "../DriverSupportPanel";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type WriteAction = (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;

const PERSONA = buildPersona().userId;
const conversation = buildSupportConversation();

afterEach(() => vi.clearAllMocks());

describe("DriverSupportPanel", () => {
  it("offers to open a conversation when there is none", () => {
    render(
      <DriverSupportPanel personaId={PERSONA} support={{ status: "ok", conversation: null }} />,
    );

    expect(screen.getByText(/Ainda sem conversas de suporte/)).toBeInTheDocument();
    expect(screen.getByLabelText("Assunto")).toHaveValue("OTHER");
    expect(
      screen.getByRole("button", { name: "Abrir conversa com o suporte" }),
    ).toBeInTheDocument();
  });

  it("shows the open conversation as the app does and writes in it", () => {
    render(<DriverSupportPanel personaId={PERSONA} support={{ status: "ok", conversation }} />);

    expect(screen.getByRole("link", { name: conversation.code })).toHaveAttribute(
      "href",
      `/support/${conversation.id}`,
    );
    expect(
      screen.getByRole("list", {
        name: `Conversa de suporte ${conversation.code} vista pelo motorista`,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Assunto")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar ao suporte" })).toBeInTheDocument();
  });

  it("says a closed conversation stays closed, and reports a failure", () => {
    const { rerender } = render(
      <DriverSupportPanel
        personaId={PERSONA}
        support={{
          status: "ok",
          conversation: { ...conversation, status: "CLOSED", statusLabel: "Encerrada" },
        }}
      />,
    );
    expect(screen.getByText(/escrever abre uma conversa nova/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Abrir conversa com o suporte" }),
    ).toBeInTheDocument();

    rerender(
      <DriverSupportPanel
        personaId={PERSONA}
        support={{ status: "error", message: "Sem rede." }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sem rede.");
  });
});

describe("DriverSupportForm", () => {
  it("sends the topic and the message, then clears it", async () => {
    const user = userEvent.setup();
    const action = vi.fn<WriteAction>().mockResolvedValue({ data: null, message: "Aberta." });
    render(<DriverSupportForm action={action} inConversation={false} />);

    await user.selectOptions(screen.getByLabelText("Assunto"), "DOCUMENTS");
    await user.type(screen.getByLabelText("Mensagem ao suporte"), "A carta caducou.");
    await user.click(screen.getByRole("button", { name: "Abrir conversa com o suporte" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Aberta."));
    const sent = action.mock.calls[0]![1];
    expect(sent.get("topic")).toBe("DOCUMENTS");
    expect(sent.get("message")).toBe("A carta caducou.");
    expect(screen.getByLabelText("Mensagem ao suporte")).toHaveValue("");
  });

  it("keeps a refused message with the reason", async () => {
    const user = userEvent.setup();
    const action = vi
      .fn<WriteAction>()
      .mockResolvedValue({ error: { general: ["Conversa de suporte não encontrada."] } });
    render(<DriverSupportForm action={action} inConversation />);

    await user.type(screen.getByLabelText("Mensagem ao suporte"), "Olá?");
    await user.click(screen.getByRole("button", { name: "Enviar ao suporte" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Conversa de suporte não encontrada.",
    );
    expect(screen.getByLabelText("Mensagem ao suporte")).toHaveValue("Olá?");
  });
});
