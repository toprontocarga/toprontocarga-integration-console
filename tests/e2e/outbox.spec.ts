import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). Its state is shared by the whole run,
// so the message this file makes arrive goes to a number no other test uses.

test.describe("Caixa de saída", () => {
  test("lists the codes the backend sent and filters by phone", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Caixa de saída" }).click();

    const messages = page.getByRole("list", { name: "Mensagens enviadas" });
    await expect(messages.getByRole("article", { name: "SMS para +244923000444" })).toContainText(
      "482913",
    );
    await expect(
      messages.getByRole("article", { name: "Email para bruno@teste.ao" }),
    ).toBeVisible();

    await page.getByLabel("Destinatário").fill("923000111");
    await page.getByRole("button", { name: "Filtrar" }).click();

    await expect(page).toHaveURL(/to=923000111/);
    await expect(messages.getByRole("article", { name: "SMS para +244923000111" })).toContainText(
      "123456",
    );
    await expect(messages.getByText("482913")).toHaveCount(0);
  });

  test("shows only the emails on the Email tab", async ({ page }) => {
    await page.goto("/outbox");
    await page
      .getByRole("navigation", { name: "Canal" })
      .getByRole("link", { name: "Email" })
      .click();

    await expect(page).toHaveURL(/channel=EMAIL/);
    const messages = page.getByRole("list", { name: "Mensagens enviadas" });
    await expect(
      messages.getByRole("article", { name: "Email para bruno@teste.ao" }),
    ).toBeVisible();
    await expect(messages.getByRole("article", { name: /^SMS para/ })).toHaveCount(0);
  });

  test("copies a code", async ({ context, page }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/outbox?to=923000444");

    await page.getByRole("button", { name: "Copiar código 482913 de +244923000444" }).click();

    await expect(page.getByText("Código 482913 copiado.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("482913");
  });

  test("marks a message that arrives while the page is open", async ({ context, page }) => {
    const digits = `9237${String(Math.floor(Math.random() * 100_000)).padStart(5, "0")}`;
    await page.goto(`/outbox?to=${digits}`);
    await expect(page.getByText(/Última atualização às/)).toBeVisible();

    // Another tab sends the account recovery code to that number
    const recovery = await context.newPage();
    await recovery.goto("/account-recovery?q=923000111");
    const form = recovery.getByRole("form", { name: "Recuperação de Ana Lopes" });
    await form.getByLabel("Número novo").fill(digits);
    await form.getByLabel("Número do BI").fill("004567890LA041");
    await form
      .getByLabel("Como foi confirmada a identidade")
      .fill("Perguntas de segurança e foto do BI enviada.");
    await form.getByRole("button", { name: "Enviar código ao número novo" }).click();
    await expect(recovery.getByText("Confere com o KYC aprovado")).toBeVisible();
    await recovery.close();

    // The next poll (every 5 s) brings it, marked as new
    await expect(page.getByText("1 mensagem nova desde que abriste a página.")).toBeVisible({
      timeout: 15_000,
    });
    const message = page.getByRole("article", { name: `SMS para +244${digits}` });
    await expect(message).toHaveAttribute("data-new", "true");
    await expect(message.getByText("Nova")).toBeVisible();

    await page.getByRole("button", { name: "Marcar como vistas" }).click();
    await expect(page.getByText("1 mensagem nova desde que abriste a página.")).toHaveCount(0);
    await expect(message).toHaveAttribute("data-new", "false");
  });
});
