import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UserSearchNotice } from "@/features/users/components/UserSearchNotice";

describe("UserSearchNotice", () => {
  it("invites to search before any search", () => {
    render(<UserSearchNotice result={{ status: "idle" }} idleMessage="Procura o cliente." />);
    expect(screen.getByText("Procura o cliente.")).toBeInTheDocument();
  });

  it("explains an invalid term and a failed search", () => {
    const { rerender } = render(
      <UserSearchNotice
        result={{ status: "invalid", term: "ana", message: "Indica o telefone." }}
        idleMessage=""
      />,
    );
    expect(screen.getByText("Pesquisa inválida")).toBeInTheDocument();
    expect(screen.getByText("Indica o telefone.")).toBeInTheDocument();

    rerender(
      <UserSearchNotice
        result={{ status: "error", term: "923", message: "Sem ligação." }}
        idleMessage=""
      />,
    );
    expect(screen.getByText("A pesquisa falhou")).toBeInTheDocument();
  });

  it("says when nothing usable was found", () => {
    render(
      <UserSearchNotice
        result={{ status: "ok", term: "923000222", users: [] }}
        idleMessage=""
        emptyMessage="Nenhum cliente."
      />,
    );
    expect(screen.getByText('Sem resultados para "923000222"')).toBeInTheDocument();
    expect(screen.getByText("Nenhum cliente.")).toBeInTheDocument();
  });

  it("stays out of the way when there are accounts to show", () => {
    const { container } = render(
      <UserSearchNotice
        result={{ status: "ok", term: "923", users: [] }}
        idleMessage=""
        usableCount={1}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
