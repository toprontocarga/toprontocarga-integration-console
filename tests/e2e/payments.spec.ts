import { expect, test } from "@playwright/test";

// MSW state is shared by the run: only simulations that give the same answer every time.

test.describe("Pagamentos", () => {
  test("shows an account's wallet with the simulations it allows", async ({ page }) => {
    await page.goto("/payments");

    await page.getByRole("searchbox", { name: "Telefone, email ou ID da conta" }).fill("923000111");
    await page.getByRole("button", { name: "Procurar" }).click();

    await expect(page.getByText("Carteira ativa")).toBeVisible();
    const deposits = page.getByRole("table", { name: "Últimos carregamentos" });
    await expect(
      deposits.getByRole("button", { name: "Confirmar: carregamento 900123456" }),
    ).toBeVisible();
    await expect(deposits.getByRole("row", { name: /900000001/ }).getByRole("button")).toHaveCount(
      0,
    );
  });

  test("explains a top-up that was already processed", async ({ page }) => {
    await page.goto("/payments");

    await page.getByLabel("Referência de pagamento").fill("900000001");
    await page.getByRole("button", { name: "Confirmar pagamento" }).click();

    // Next's route announcer is also an alert: look for the form's own message
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Este carregamento já tinha sido processado; nada mudou." }),
    ).toBeVisible();
  });
});
