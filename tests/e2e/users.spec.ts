import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). These tests only read.

test.describe("Utilizadores", () => {
  test("finds a driver and shows what blocks the account, with the page that solves it", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Utilizadores" }).click();

    await page.getByRole("searchbox", { name: "Telefone, email ou ID da conta" }).fill("923000222");
    await page.getByRole("button", { name: "Procurar" }).click();
    await page.getByRole("link", { name: "Ver o estado da conta de Bruno Mendes" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Bruno Mendes" })).toBeVisible();
    const state = page.getByRole("list", { name: "Estado da conta" });
    await expect(state.getByText("Em ordem: KYC aprovado (Bilhete de Identidade)")).toBeVisible();
    await expect(
      state.getByRole("link", { name: "Aprovar: Conta de motorista por aprovar" }),
    ).toHaveAttribute("href", /\/approvals\?queue=driver-kyc&q=/);
    await expect(
      state.getByRole("link", { name: "Verificar: 1 veículo por verificar" }),
    ).toHaveAttribute("href", /\/approvals\?queue=vehicles/);
    await expect(state.getByText("Sem localização")).toBeVisible();

    const freights = page.getByRole("region", { name: "Fretes recentes" });
    await expect(freights.getByRole("link", { name: "TP-20261224-AB12CD" })).toBeVisible();
  });

  test("opens the outbox filtered by the account's phone", async ({ page }) => {
    await page.goto("/users?q=923000222");
    await page.getByRole("link", { name: "Ver o estado da conta de Bruno Mendes" }).click();

    await page
      .getByRole("navigation", { name: "Ações sobre a conta" })
      .getByRole("link", { name: "Mensagens enviadas" })
      .click();

    await expect(page).toHaveURL(/\/outbox\?to=%2B244923000222/);
    await expect(page.getByLabel("Destinatário")).toHaveValue("+244923000222");
  });

  test("answers when the account does not exist", async ({ page }) => {
    await page.goto("/users/00000000-0000-4000-8000-000000000999");

    await expect(page.getByText("Conta não encontrada")).toBeVisible();
  });
});
