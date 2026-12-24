import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";
import { SimulationButtons } from "@/features/payments/components/SimulationButtons";
import { SimulationForm } from "@/features/payments/components/SimulationForm";
import type { SimulationAction } from "@/features/payments/components/simulation.types";
import { WalletActivity } from "@/features/payments/components/WalletActivity";
import type { DevUser, DevUserWallet } from "@/features/users";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const outcomes = [
  { value: "CONFIRMED", label: "Confirmar" },
  { value: "FAILED", label: "Falhar", variant: "outline" as const },
];

function lastForm(action: ReturnType<typeof vi.fn>) {
  return Object.fromEntries((action.mock.calls.at(-1)?.[1] as FormData).entries());
}

describe("SimulationButtons", () => {
  it("sends the row's reference with the chosen outcome", async () => {
    const action = vi.fn<SimulationAction<null>>().mockResolvedValue({
      data: null,
      message: "Carregamento confirmado.",
    });
    render(
      <SimulationButtons
        action={action}
        fields={{ reference: "900123456" }}
        outcomes={outcomes}
        subject="carregamento 900123456"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Falhar: carregamento 900123456" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Carregamento confirmado."));
    expect(lastForm(action)).toEqual({ reference: "900123456", outcome: "FAILED" });
  });

  it("reports a refusal as an error toast", async () => {
    const action = vi.fn<SimulationAction<null>>().mockResolvedValue({
      error: { general: ["Nada mudou."] },
    });
    render(
      <SimulationButtons
        action={action}
        fields={{ reference: "1" }}
        outcomes={outcomes}
        subject="x"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Confirmar: x" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nada mudou."));
  });
});

describe("SimulationForm", () => {
  it("submits the typed value and shows the errors in the form", async () => {
    const action = vi.fn<SimulationAction<null>>().mockResolvedValue({
      error: { general: ["Não existe nenhum levantamento com esse ID."] },
    });
    render(
      <SimulationForm
        action={action}
        title="Transferência de levantamento"
        description="Só para levantamentos em processamento."
        field={{ name: "withdrawalId", label: "ID do levantamento", placeholder: "UUID" }}
        outcomes={[{ value: "COMPLETED", label: "Concluir transferência" }]}
      />,
    );

    await userEvent.type(screen.getByLabelText("ID do levantamento"), "w-404");
    await userEvent.click(screen.getByRole("button", { name: "Concluir transferência" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não existe nenhum levantamento com esse ID.",
    );
    expect(lastForm(action)).toEqual({ withdrawalId: "w-404", reason: "", outcome: "COMPLETED" });
  });
});

describe("WalletActivity", () => {
  const wallet: DevUserWallet = {
    id: "wallet-1",
    status: "ACTIVE",
    currency: "AOA",
    balanceCents: 1_500_050,
    heldCents: 0,
    availableCents: 1_500_050,
    recentDeposits: [
      {
        id: "d1",
        reference: "900123456",
        method: "MULTICAIXA_REFERENCE",
        amountCents: 1_000_000,
        status: "PENDING",
        expiresAt: "2026-12-24T09:30:00.000Z",
        createdAt: "2026-12-24T09:30:00.000Z",
      },
      {
        id: "d2",
        reference: "900000001",
        method: "MULTICAIXA_REFERENCE",
        amountCents: 500_000,
        status: "CONFIRMED",
        expiresAt: "2026-12-24T09:30:00.000Z",
        createdAt: "2026-12-24T09:30:00.000Z",
      },
    ],
    recentWithdrawals: [
      {
        id: "w1",
        amountCents: 300_000,
        feeCents: 10_000,
        destinationMethod: "MULTICAIXA_EXPRESS",
        status: "PROCESSING",
        failureReason: null,
        createdAt: "2026-12-24T09:30:00.000Z",
      },
      {
        id: "w2",
        amountCents: 200_000,
        feeCents: 10_000,
        destinationMethod: "MULTICAIXA_EXPRESS",
        status: "PENDING_APPROVAL",
        failureReason: null,
        createdAt: "2026-12-24T09:30:00.000Z",
      },
    ],
  };
  const user: DevUser & { wallet: DevUserWallet } = {
    id: "user-1",
    firstName: "Ana",
    lastName: "Lopes",
    email: "ana@teste.ao",
    phone: "+244923000111",
    role: "CUSTOMER",
    isVerified: true,
    createdAt: "2026-12-24T09:30:00.000Z",
    identityVerifications: [],
    wallet,
    driver: null,
  };

  it("offers only the simulations that can still change something", () => {
    render(<WalletActivity user={user} />);

    const deposits = screen.getByRole("table", { name: "Últimos carregamentos" });
    const [, pendingRow, confirmedRow] = within(deposits).getAllByRole("row");
    expect(
      within(pendingRow!).getByRole("button", { name: "Confirmar: carregamento 900123456" }),
    ).toBeInTheDocument();
    expect(
      within(pendingRow!).getByRole("button", { name: "Falhar: carregamento 900123456" }),
    ).toBeInTheDocument();
    expect(within(confirmedRow!).queryByRole("button")).not.toBeInTheDocument();

    const withdrawals = screen.getByRole("table", { name: "Últimos levantamentos" });
    const [, processingRow, pendingApprovalRow] = within(withdrawals).getAllByRole("row");
    expect(
      within(processingRow!).getByRole("button", { name: /^Concluir: levantamento/ }),
    ).toBeInTheDocument();
    expect(within(pendingApprovalRow!).getByRole("link", { name: "Aprovar" })).toHaveAttribute(
      "href",
      "/approvals?queue=withdrawals",
    );
  });

  it("shows the wallet balances in kwanzas", () => {
    render(<WalletActivity user={user} />);

    expect(screen.getByText("Carteira ativa")).toBeInTheDocument();
    expect(screen.getAllByText(/^15 000,50/)).toHaveLength(2);
  });
});
