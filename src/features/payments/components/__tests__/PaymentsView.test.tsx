import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PaymentsView } from "@/features/payments/components/PaymentsView";
import { buildDevUser } from "@/tests/fixtures/dev-user";

describe("PaymentsView", () => {
  it("always offers the forms by reference and id", () => {
    render(<PaymentsView search={{ status: "idle" }} />);

    expect(screen.getByLabelText("Referência de pagamento")).toBeInTheDocument();
    expect(screen.getByLabelText("ID do levantamento")).toBeInTheDocument();
    expect(
      screen.getByText("Procura a conta de teste para ver a carteira e simular os pagamentos."),
    ).toBeInTheDocument();
  });

  it("explains an account without a wallet", () => {
    render(<PaymentsView search={{ status: "ok", term: "923000111", users: [buildDevUser()] }} />);
    expect(
      screen.getByText("A conta não tem carteira: a carteira abre quando o KYC é aprovado."),
    ).toBeInTheDocument();
  });
});
