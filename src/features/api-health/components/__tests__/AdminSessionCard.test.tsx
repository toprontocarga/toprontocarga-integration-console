import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { AdminSessionCard } from "../AdminSessionCard";

describe("AdminSessionCard", () => {
  it("shows who the console acts as", () => {
    render(
      <AdminSessionCard
        session={{
          status: "active",
          fullName: "Consola Integração",
          email: "consola@topronto.ao",
          adminRole: "SUPER_ADMIN",
        }}
      />,
    );

    const card = screen.getByRole("group", { name: "Sessão admin ativa" });
    expect(card).toHaveTextContent("Consola Integração");
    expect(card).toHaveTextContent("consola@topronto.ao");
    expect(card).toHaveTextContent("SUPER_ADMIN");
  });

  it("shows the error and which settings to check", () => {
    render(
      <AdminSessionCard
        session={{ status: "error", message: "Email ou palavra-passe incorretos." }}
      />,
    );

    const card = screen.getByRole("group", { name: "Sem sessão admin" });
    expect(card).toHaveTextContent("Email ou palavra-passe incorretos.");
    expect(card).toHaveTextContent("CONSOLE_ADMIN_TOTP_SECRET");
  });
});
