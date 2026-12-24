import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountRecoveryView } from "@/features/account-recovery/components/AccountRecoveryView";
import { buildDevUser } from "@/tests/fixtures/dev-user";

describe("AccountRecoveryView", () => {
  it("offers the recovery only to customers", () => {
    render(
      <AccountRecoveryView
        search={{
          status: "ok",
          term: "teste.ao",
          users: [
            buildDevUser(),
            buildDevUser({ id: "user-2", firstName: "Bruno", role: "DRIVER" }),
          ],
        }}
      />,
    );

    expect(screen.getByRole("form", { name: "Recuperação de Ana Lopes" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: /Bruno/ })).not.toBeInTheDocument();
    expect(screen.getByText("KYC: não submetido")).toBeInTheDocument();
  });
});
