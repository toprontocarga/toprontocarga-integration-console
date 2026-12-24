import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";
import { ReviewDecision } from "@/features/approvals/components/ReviewDecision";
import type { DecisionAction } from "@/features/approvals/components/ReviewDecision.types";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function submittedFields(action: ReturnType<typeof vi.fn>) {
  const formData = action.mock.calls.at(-1)?.[1] as FormData;
  return Object.fromEntries(formData.entries());
}

describe("ReviewDecision", () => {
  it("approves at once and confirms with a toast", async () => {
    const action = vi.fn<DecisionAction<{ id: string }>>().mockResolvedValue({
      data: { id: "1" },
      message: "Veículo verificado.",
    });
    render(<ReviewDecision action={action} subject="veículo LD-12" reasonMinLength={1} />);

    await userEvent.click(screen.getByRole("button", { name: "Aprovar: veículo LD-12" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Veículo verificado."));
    expect(submittedFields(action)).toEqual({ decision: "APPROVE" });
  });

  it("asks for the reason before rejecting", async () => {
    const action = vi.fn<DecisionAction<null>>().mockResolvedValue({
      data: null,
      message: "Recusado.",
    });
    render(<ReviewDecision action={action} subject="KYC de Ana" reasonMinLength={5} />);

    await userEvent.click(screen.getByRole("button", { name: "Recusar: KYC de Ana" }));
    const reason = screen.getByLabelText("Motivo da recusa");
    expect(reason).toHaveAttribute("minlength", "5");
    await userEvent.type(reason, "Selfie desfocada");
    await userEvent.click(screen.getByRole("button", { name: "Confirmar recusa" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Recusado."));
    expect(submittedFields(action)).toEqual({ decision: "REJECT", reason: "Selfie desfocada" });
    // Back to the two buttons, ready for the next decision
    expect(screen.getByRole("button", { name: "Aprovar: KYC de Ana" })).toBeInTheDocument();
  });

  it("keeps the form open with the field error", async () => {
    const action = vi.fn<DecisionAction<null>>().mockResolvedValue({
      error: { reason: ["Indica o motivo da recusa."] },
    });
    render(<ReviewDecision action={action} subject="empresa" reasonMinLength={1} />);

    await userEvent.click(screen.getByRole("button", { name: "Recusar: empresa" }));
    await userEvent.type(screen.getByLabelText("Motivo da recusa"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Confirmar recusa" }));

    expect(await screen.findByText("Indica o motivo da recusa.")).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo da recusa")).toBeInTheDocument();
  });

  it("shows the backend refusal", async () => {
    const action = vi.fn<DecisionAction<null>>().mockResolvedValue({
      error: { general: ["O levantamento já foi decidido."] },
    });
    render(<ReviewDecision action={action} subject="levantamento" reasonMinLength={5} />);

    await userEvent.click(screen.getByRole("button", { name: "Aprovar: levantamento" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("O levantamento já foi decidido.");
    expect(toast.success).not.toHaveBeenCalledWith(expect.stringContaining("levantamento"));
  });

  it("asks for the mandatory note before approving", async () => {
    const action = vi.fn<DecisionAction<null>>().mockResolvedValue({
      data: null,
      message: "Aprovado com justificação.",
    });
    render(
      <ReviewDecision
        action={action}
        subject="KYC de Carla"
        approveDecision="APPROVE_DUPLICATE"
        approveNote={{ name: "justification", label: "Justificação (BI repetido)" }}
        reasonMinLength={1}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Aprovar: KYC de Carla" }));
    expect(action).not.toHaveBeenCalled();
    await userEvent.type(
      screen.getByLabelText("Justificação (BI repetido)"),
      "Conta antiga apagada",
    );
    await userEvent.click(screen.getByRole("button", { name: "Confirmar aprovação" }));

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(submittedFields(action)).toEqual({
      decision: "APPROVE_DUPLICATE",
      justification: "Conta antiga apagada",
    });
  });
});
