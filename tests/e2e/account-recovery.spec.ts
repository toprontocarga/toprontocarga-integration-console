import { expect, test } from "@playwright/test";

test.describe("Recuperação de conta", () => {
  test("finds the customer and sends the code to the new number", async ({ page }) => {
    await page.goto("/account-recovery?q=923000111");

    const form = page.getByRole("form", { name: "Recuperação de Ana Lopes" });
    await form.getByLabel("Número novo").fill("923 999 888");
    await form.getByLabel("Número do BI").fill("004567890LA041");
    await form
      .getByLabel("Como foi confirmada a identidade")
      .fill("Perguntas de segurança e foto do BI enviada.");
    await form.getByRole("button", { name: "Enviar código ao número novo" }).click();

    await expect(page.getByText("Confere com o KYC aprovado")).toBeVisible();
    await expect(page.getByText("+244923999888").first()).toBeVisible();
  });

  test("shows only customers", async ({ page }) => {
    await page.goto("/account-recovery?q=923000222");

    await expect(
      page.getByText("A recuperação só existe para clientes; a pesquisa não encontrou nenhum."),
    ).toBeVisible();
  });
});
