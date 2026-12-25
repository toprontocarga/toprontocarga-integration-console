import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FreightDetailView, FreightList } from "@/features/freights";
import { freightSummarySchema } from "@/features/freights/schemas/freight.schema";
import { buildFreightChat, buildFreightDetail } from "@/tests/fixtures/freight";
import { MOCK_IDS } from "@/tests/mocks/admin-backend";
import { mockFreightPayload } from "@/tests/mocks/dev-tools-backend";
import { MOCK_FREIGHTS } from "@/tests/mocks/mock-ids";

describe("FreightList", () => {
  it("links each freight to its page and each party to its account", () => {
    const freight = freightSummarySchema.parse(mockFreightPayload(MOCK_FREIGHTS.inTransit.id));
    render(<FreightList result={{ status: "ok", freights: [freight] }} emptyMessage="Nada." />);

    const table = screen.getByRole("table", { name: "Fretes" });
    expect(
      within(table).getByRole("link", { name: MOCK_FREIGHTS.inTransit.trackingCode }),
    ).toHaveAttribute("href", `/freights/${MOCK_FREIGHTS.inTransit.trackingCode}`);
    expect(within(table).getByRole("link", { name: "Bruno Mendes" })).toHaveAttribute(
      "href",
      `/users/${MOCK_IDS.driver}`,
    );
    expect(within(table).getByText("Em transporte")).toBeInTheDocument();
    expect(within(table).getByText("Incidente")).toBeInTheDocument();
    expect(within(table).getByText(/9\s053,50/)).toBeInTheDocument();
  });

  it("shows the empty, invalid and error states", () => {
    const { rerender } = render(
      <FreightList
        result={{ status: "ok", freights: [] }}
        emptyMessage="Esta conta ainda não tem fretes."
      />,
    );
    expect(screen.getByText("Sem fretes")).toBeInTheDocument();
    expect(screen.getByText("Esta conta ainda não tem fretes.")).toBeInTheDocument();

    rerender(
      <FreightList
        result={{ status: "invalid", message: "O ID da conta tem de ser um UUID." }}
        emptyMessage=""
      />,
    );
    expect(screen.getByText("Filtro inválido")).toBeInTheDocument();

    rerender(<FreightList result={{ status: "error", message: "Sem ligação." }} emptyMessage="" />);
    expect(screen.getByText("Não foi possível carregar os fretes")).toBeInTheDocument();
    expect(screen.getByText("Sem ligação.")).toBeInTheDocument();
  });
});

describe("FreightDetailView", () => {
  it("shows the state, the history, the payments and the chat of the freight", () => {
    render(
      <FreightDetailView
        freight={buildFreightDetail()}
        chat={{ status: "ok", messages: buildFreightChat() }}
      />,
    );

    expect(screen.getByText(MOCK_FREIGHTS.inTransit.trackingCode)).toBeInTheDocument();
    expect(screen.getByText("Incidente aberto")).toBeInTheDocument();

    const history = screen.getByRole("list", { name: "Histórico de estados" });
    expect(within(history).getAllByRole("listitem")).toHaveLength(3);
    expect(within(history).getByText("Viagem iniciada")).toBeInTheDocument();

    const payments = screen.getByRole("table", { name: "Pagamentos do frete" });
    expect(within(payments).getByText("Cativo")).toBeInTheDocument();
    expect(within(payments).getByText("Carteira")).toBeInTheDocument();

    const chat = screen.getByRole("list", { name: "Chat do frete" });
    expect(within(chat).getByText("Cliente · Ana Lopes")).toBeInTheDocument();
    expect(within(chat).getByText("A carga está no portão.")).toBeInTheDocument();
    expect(within(chat).getByText("Localização: -8.81470, 13.23020")).toBeInTheDocument();
  });

  it("links the delivery code to the recipient's messages in the outbox", () => {
    render(
      <FreightDetailView freight={buildFreightDetail()} chat={{ status: "ok", messages: [] }} />,
    );

    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver o código na caixa de saída" })).toHaveAttribute(
      "href",
      "/outbox?to=%2B244923000444",
    );
    expect(
      screen.getByText("O cliente e o motorista ainda não trocaram mensagens."),
    ).toBeInTheDocument();
  });

  it("shows a freight with no driver yet and a chat that did not load", () => {
    render(
      <FreightDetailView
        freight={buildFreightDetail({
          driver: null,
          vehicle: null,
          deliveryCode: null,
          payments: [],
          status: "searching_driver",
        })}
        chat={{ status: "error", message: "Frete não encontrado." }}
      />,
    );

    expect(screen.getByText("Ainda sem motorista")).toBeInTheDocument();
    expect(screen.getByText("Sem movimentos de pagamento.")).toBeInTheDocument();
    expect(screen.getByText(/Sem código de entrega/)).toBeInTheDocument();
    expect(screen.getByText("Não foi possível carregar o chat")).toBeInTheDocument();
  });
});
