import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled): the fake starts with one open ticket, one
// in review and one resolved, and keeps their state for the whole run.

const OPEN_TICKET = "DSP-2026-000201";
const RESOLVED_TICKET = "DSP-2026-000203";

test.describe("Disputas", () => {
  test("moves an open ticket to review, then resolves it with the decision", async ({ page }) => {
    await page.goto("/disputes");
    await page.getByRole("link", { name: "Abertos" }).click();
    await expect(page).toHaveURL(/status=OPEN/);
    const list = page.getByRole("table", { name: "Disputas" });
    await expect(list.getByRole("row").filter({ hasText: OPEN_TICKET })).toContainText(
      "Prioridade alta",
    );

    await list.getByRole("link", { name: OPEN_TICKET }).click();
    await expect(page.getByRole("link", { name: "Prova 1" })).toBeVisible();
    const form = page.getByRole("form", { name: "Mudar o estado do ticket" });
    await form.getByRole("button", { name: "Passar a em análise" }).click();
    await expect(page.getByText(`Disputa ${OPEN_TICKET} em análise.`)).toBeVisible();
    const history = page.getByRole("list", { name: "Histórico do ticket" });
    await expect(history).toContainText("Aberto → Em análise");

    // Resolving requires the decision, which the customer is told
    await expect(form.getByLabel("Novo estado")).toHaveValue("RESOLVED");
    await expect(form.getByLabel("Decisão tomada")).toHaveAttribute("required", "");
    await form.getByLabel("Decisão tomada").fill("Reembolso parcial de 2 500 Kz.");
    await form.getByRole("button", { name: "Resolver o ticket" }).click();
    await expect(
      page.getByText(`Disputa ${OPEN_TICKET} resolvida. O frete passou a serviço concluído.`),
    ).toBeVisible();
    await expect(history).toContainText("Em análise → Resolvido");
    await expect(page.getByText("Ticket resolvido: o estado já não muda.")).toBeVisible();
  });

  test("shows a resolved ticket with its decision and no next step", async ({ page }) => {
    await page.goto("/disputes?status=RESOLVED");
    await page
      .getByRole("table", { name: "Disputas" })
      .getByRole("link", { name: RESOLVED_TICKET })
      .click();

    await expect(page.getByText("Diferença devolvida à carteira.").first()).toBeVisible();
    await expect(page.getByRole("form", { name: "Mudar o estado do ticket" })).toHaveCount(0);
  });
});
