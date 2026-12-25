import { expect, test, type Page } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). The fake support backend also plays the
// admin API's `/support` gateway: what a driver persona writes reaches the console's stream as
// the WebSocket would. State lasts the whole run, so the live test uses a driver of its own.

const CLOSED_CONVERSATION = "SUP-2026-000103";

async function createDriver(page: Page): Promise<string> {
  await page.goto("/personas");
  const form = page.getByRole("form", { name: "Criar persona" });
  await form.getByRole("radio", { name: "Motorista" }).check();
  await form.getByLabel("Etiqueta").fill(`Suporte E2E ${Date.now()}`);
  await form.getByRole("button", { name: "Criar persona" }).click();

  const link = page.getByRole("link", { name: "Abrir no simulador" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  return new URL(href ?? "", "http://console.test").searchParams.get("persona") ?? "";
}

test.describe("Suporte", () => {
  test("a driver's conversation reaches the queue live and the reply reaches the driver", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const driverId = await createDriver(page);

    // The console's queue, open in its own tab before the driver writes
    const consoleTab = await context.newPage();
    await consoleTab.goto("/support");
    await expect(consoleTab.getByText("Em direto", { exact: true })).toBeVisible();

    // The driver persona opens a conversation from the simulator
    await page.goto(`/simulators/driver?persona=${driverId}`);
    const driverForm = page.getByRole("form", { name: "Escrever ao suporte" });
    const question = `A app não mostra os ganhos de ontem (${Date.now()}).`;
    await driverForm.getByLabel("Assunto").selectOption("PAYMENTS_EARNINGS");
    await driverForm.getByLabel("Mensagem ao suporte").fill(question);
    await driverForm.getByRole("button", { name: "Abrir conversa com o suporte" }).click();
    const codeLink = page.getByRole("link", { name: /^SUP-\d{4}-\d{6}$/ });
    await expect(codeLink).toBeVisible();
    const code = (await codeLink.textContent()) ?? "";

    // The queue shows it without a reload
    await expect(
      consoleTab.getByText(`1 conversa nova desde que abriste a página: ${code}.`),
    ).toBeVisible();
    const queue = consoleTab.getByRole("table", { name: "Fila de suporte" });
    await expect(queue.getByRole("row").filter({ hasText: question })).toContainText(code);

    // Support opens it; the driver's next message arrives live on the conversation page
    await queue.getByRole("link", { name: code }).click();
    await expect(
      consoleTab.getByRole("heading", { level: 1, name: `Conversa ${code}` }),
    ).toBeVisible();
    await expect(consoleTab.getByText("Em direto", { exact: true })).toBeVisible();
    const followUp = "Já reiniciei a app e continua igual.";
    await page.getByLabel("Mensagem ao suporte").fill(followUp);
    await page.getByRole("button", { name: "Enviar ao suporte" }).click();
    const messages = consoleTab.getByRole("list", { name: `Mensagens da conversa ${code}` });
    await expect(messages).toContainText(followUp);

    // Support answers and closes; the driver sees the answer in the app
    const answer = "Os ganhos de ontem já estão na carteira.";
    const reply = consoleTab.getByRole("form", { name: "Responder na conversa" });
    await reply.getByLabel("Resposta").fill(answer);
    await reply.getByLabel("Encerrar a conversa depois de enviar").check();
    await reply.getByRole("button", { name: "Enviar e encerrar" }).click();
    await expect(consoleTab.getByText("Resposta enviada com sucesso.")).toBeVisible();
    await expect(messages).toContainText(answer);

    await page.reload();
    await expect(
      page.getByRole("list", { name: `Conversa de suporte ${code} vista pelo motorista` }),
    ).toContainText(answer);
    await expect(
      page.getByText("Conversa encerrada: escrever abre uma conversa nova."),
    ).toBeVisible();
  });

  test("filters the queue and asks for a reply or the closing", async ({ page }) => {
    await page.goto("/support");
    await page.getByRole("link", { name: "Encerradas" }).click();
    await expect(page).toHaveURL(/status=CLOSED/);
    const queue = page.getByRole("table", { name: "Fila de suporte" });
    await expect(queue.getByRole("link", { name: CLOSED_CONVERSATION })).toBeVisible();

    await queue.getByRole("link", { name: CLOSED_CONVERSATION }).click();
    await expect(
      page.getByText("A conversa está encerrada: responder volta a abri-la."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Enviar resposta" }).click();
    await expect(
      page.getByText("Escreve a resposta, ou marca para encerrar a conversa."),
    ).toBeVisible();
  });

  test("answers 404 for a conversation that does not exist", async ({ page }) => {
    await page.goto("/support/0f1e2d3c-0000-4000-8000-0000000000ff");

    await expect(page.getByText("Conversa não encontrada")).toBeVisible();
  });
});
