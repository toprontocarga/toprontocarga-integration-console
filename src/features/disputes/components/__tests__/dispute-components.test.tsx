import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildDispute } from "@/tests/fixtures/support";
import { DisputeDetailView } from "../DisputeDetailView";
import { DisputeFilters, DisputeList } from "../DisputeList";
import { DisputeStatusForm } from "../DisputeStatusForm";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type StatusAction = (
  previous: ActionState<null>,
  formData: FormData,
) => Promise<ActionResult<null>>;

const dispute = buildDispute();

afterEach(() => vi.clearAllMocks());

describe("DisputeList", () => {
  it("lists each ticket with its state, problem and request", () => {
    const resolved = buildDispute({
      id: "resolved-id",
      code: "DSP-2026-000203",
      status: "RESOLVED",
      isHighPriority: false,
      refundAvailable: false,
      type: "OVERCHARGE",
    });
    render(
      <DisputeList
        result={{ status: "ok", disputes: [dispute, resolved], total: 2 }}
        filter={{}}
      />,
    );

    const rows = within(screen.getByRole("table", { name: "Disputas" })).getAllByRole("row");
    expect(within(rows[1]!).getByRole("link", { name: dispute.code })).toHaveAttribute(
      "href",
      `/disputes/${dispute.id}`,
    );
    expect(rows[1]).toHaveTextContent("Prioridade alta");
    expect(rows[1]).toHaveTextContent("Mercadoria danificada");
    expect(rows[1]).toHaveTextContent("Reembolso parcial");
    expect(rows[2]).toHaveTextContent("Resolvido");
    expect(rows[2]).toHaveTextContent("Sem reembolso possível");
  });

  it("explains an empty list, a bad filter and a failure", () => {
    const { rerender } = render(
      <DisputeList result={{ status: "ok", disputes: [], total: 0 }} filter={{ status: "OPEN" }} />,
    );
    expect(screen.getByText("Nenhum ticket com este estado.")).toBeInTheDocument();

    rerender(<DisputeList result={{ status: "ok", disputes: [], total: 0 }} filter={{}} />);
    expect(screen.getByText(/depois da entrega aparecem aqui/)).toBeInTheDocument();

    rerender(
      <DisputeList result={{ status: "invalid", message: "Estado desconhecido." }} filter={{}} />,
    );
    expect(screen.getByText("Filtro inválido")).toBeInTheDocument();

    rerender(<DisputeList result={{ status: "error", message: "Sem acesso." }} filter={{}} />);
    expect(screen.getByText("Não foi possível carregar as disputas")).toBeInTheDocument();
  });

  it("filters by state through the URL", () => {
    render(<DisputeFilters filter={{}} />);

    expect(screen.getByRole("link", { name: "Em análise" })).toHaveAttribute(
      "href",
      "/disputes?status=IN_REVIEW",
    );
  });
});

describe("DisputeStatusForm", () => {
  it("moves to review without a note", async () => {
    const user = userEvent.setup();
    const action = vi.fn<StatusAction>().mockResolvedValue({ data: null, message: "Em análise." });
    render(<DisputeStatusForm action={action} nextStatuses={["IN_REVIEW", "RESOLVED"]} />);

    expect(screen.getByLabelText("Nota (opcional)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Passar a em análise" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Em análise."));
    expect(action.mock.calls[0]![1].get("status")).toBe("IN_REVIEW");
  });

  it("asks for the decision when resolving and keeps a refused one", async () => {
    const user = userEvent.setup();
    const action = vi.fn<StatusAction>().mockResolvedValue({
      error: { note: ["Indica a decisão tomada para resolver o ticket."] },
    });
    render(<DisputeStatusForm action={action} nextStatuses={["IN_REVIEW", "RESOLVED"]} />);

    await user.selectOptions(screen.getByLabelText("Novo estado"), "RESOLVED");
    await user.type(screen.getByLabelText("Decisão tomada"), "Sem reembolso.");
    await user.click(screen.getByRole("button", { name: "Resolver o ticket" }));

    expect(
      await screen.findByText("Indica a decisão tomada para resolver o ticket."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Decisão tomada")).toHaveValue("Sem reembolso.");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("DisputeDetailView", () => {
  it("shows the ticket, its evidence and the next step", () => {
    render(<DisputeDetailView dispute={dispute} />);

    expect(screen.getByText("Prioridade alta")).toBeInTheDocument();
    expect(screen.getByText(dispute.description)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Prova 1" })).toHaveAttribute(
      "href",
      dispute.evidence[0]!.photoUrl,
    );
    expect(screen.getByText("Ainda ninguém mexeu no ticket.")).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Mudar o estado do ticket" })).toBeInTheDocument();
  });

  it("shows the history and the decision of a resolved ticket, with no form", () => {
    render(
      <DisputeDetailView
        dispute={buildDispute({
          status: "RESOLVED",
          refundAvailable: false,
          inReviewAt: "2026-12-24T08:00:00.000Z",
          resolvedAt: "2026-12-24T09:00:00.000Z",
          resolutionNote: "Reembolso parcial.",
          statusHistory: [
            {
              fromStatus: "OPEN",
              toStatus: "IN_REVIEW",
              note: null,
              changedByAdminId: "admin-console-1",
              createdAt: "2026-12-24T08:00:00.000Z",
            },
            {
              fromStatus: "IN_REVIEW",
              toStatus: "RESOLVED",
              note: "Reembolso parcial.",
              changedByAdminId: "admin-console-1",
              createdAt: "2026-12-24T09:00:00.000Z",
            },
          ],
        })}
      />,
    );

    const history = screen.getByRole("list", { name: "Histórico do ticket" });
    expect(within(history).getAllByRole("listitem")).toHaveLength(2);
    expect(history).toHaveTextContent("Em análise → Resolvido");
    expect(screen.getByText("Não: o pagamento já foi capturado")).toBeInTheDocument();
    expect(screen.getByText("Em análise desde")).toBeInTheDocument();
    expect(screen.getByText("Resolvido em")).toBeInTheDocument();
    expect(screen.getByText("Ticket resolvido: o estado já não muda.")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });
});
