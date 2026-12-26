import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { LoginFormState } from "@/features/auth/types";
import { LoginForm } from "../LoginForm";
import { LoginView } from "../LoginView";
import { SessionMenu } from "../SessionMenu";

type LoginAction = (previous: LoginFormState, formData: FormData) => Promise<LoginFormState>;

describe("LoginForm", () => {
  it("sends the username, the password and the page to come back to", async () => {
    const action = vi.fn<LoginAction>().mockResolvedValue(null);
    render(<LoginForm action={action} nextPath="/personas" />);

    await userEvent.type(screen.getByLabelText("Utilizador"), "equipa-cliente");
    await userEvent.type(screen.getByLabelText("Senha", { exact: true }), "toprontocarga@2027");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const formData = action.mock.calls[0]![1];
    expect(Object.fromEntries(formData.entries())).toEqual({
      next: "/personas",
      username: "equipa-cliente",
      password: "toprontocarga@2027",
    });
  });

  it("shows the refusal and keeps the username typed", async () => {
    const action = vi.fn<LoginAction>().mockResolvedValue({
      error: { general: ["Utilizador ou senha incorretos."] },
      username: "equipa-cliente",
    });
    render(<LoginForm action={action} nextPath="/" />);

    await userEvent.type(screen.getByLabelText("Utilizador"), "equipa-cliente");
    await userEvent.type(screen.getByLabelText("Senha", { exact: true }), "errada");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Utilizador ou senha incorretos.");
    expect(screen.getByLabelText("Utilizador")).toHaveValue("equipa-cliente");
    expect(screen.getByLabelText("Senha", { exact: true })).toHaveValue("");
  });

  it("asks the browser for saved credentials", () => {
    render(<LoginForm action={vi.fn<LoginAction>()} nextPath="/" />);

    expect(screen.getByLabelText("Utilizador")).toHaveAttribute("autocomplete", "username");
    expect(screen.getByLabelText("Senha", { exact: true })).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
  });
});

describe("LoginView", () => {
  it("names the console and the environment", () => {
    render(<LoginView environmentLabel="HML" nextPath="/" />);

    expect(screen.getByRole("heading", { name: "Consola de integração" })).toBeInTheDocument();
    expect(screen.getByTitle("Ambiente: HML")).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Entrar na consola" })).toBeInTheDocument();
  });
});

describe("SessionMenu", () => {
  it("shows who is logged in and a way out", () => {
    render(<SessionMenu username="equipa-motorista" />);

    expect(screen.getByText("equipa-motorista")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toHaveAttribute("type", "submit");
  });
});
