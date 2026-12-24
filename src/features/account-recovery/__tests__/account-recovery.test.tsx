import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReleasedRecovery } from "@/features/account-recovery/actions/release-account-recovery";
import { AccountRecoveryForm } from "@/features/account-recovery/components/AccountRecoveryForm";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type Action = (
  previous: ActionState<ReleasedRecovery>,
  formData: FormData,
) => Promise<ActionResult<ReleasedRecovery>>;

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText("Número novo"), "923999888");
  await userEvent.type(screen.getByLabelText("Número do BI"), "004567890LA041");
  await userEvent.type(
    screen.getByLabelText("Como foi confirmada a identidade"),
    "Perguntas de segurança e foto do BI.",
  );
  await userEvent.click(screen.getByRole("button", { name: "Enviar código ao número novo" }));
}

describe("AccountRecoveryForm", () => {
  it("shows where the code went and whether the ID card matched", async () => {
    const action = vi.fn<Action>().mockResolvedValue({
      data: {
        recoveryId: "recovery-1",
        customerId: "user-1",
        newPhone: "+244923999888",
        expiresAt: "2026-12-24T09:45:00.000Z",
        kycMatched: true,
      },
      message: "Recuperação iniciada.",
    });
    render(<AccountRecoveryForm action={action} customerName="Ana Lopes" />);

    await fillAndSubmit();

    expect(await screen.findByText("+244923999888")).toBeInTheDocument();
    expect(screen.getByText("10:45:00")).toBeInTheDocument();
    expect(screen.getByText("Confere com o KYC aprovado")).toBeInTheDocument();
    const sent = Object.fromEntries((action.mock.calls[0]?.[1] as FormData).entries());
    expect(sent).toEqual({
      newPhone: "923999888",
      identityDocumentNumber: "004567890LA041",
      verificationNote: "Perguntas de segurança e foto do BI.",
    });
  });

  it("shows the backend refusal", async () => {
    const action = vi.fn<Action>().mockResolvedValue({
      error: { general: ["O número novo é igual ao atual."] },
    });
    render(<AccountRecoveryForm action={action} customerName="Ana Lopes" />);

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("O número novo é igual ao atual.");
  });
});
