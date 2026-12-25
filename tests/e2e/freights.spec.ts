import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). These tests only read.

test.describe("Fretes", () => {
  test("filters the list by status", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Fretes", exact: true }).click();

    const table = page.getByRole("table", { name: "Fretes" });
    await expect(table.getByRole("link", { name: "TP-20261224-EF34GH" })).toBeVisible();

    const statusFilter = page.getByRole("form", { name: "Filtrar por estado" });
    await statusFilter.getByLabel("Estado").selectOption({ label: "Em transporte" });
    await statusFilter.getByRole("button", { name: "Filtrar" }).click();

    await expect(page).toHaveURL(/status=in_transit/);
    await expect(table.getByRole("link", { name: "TP-20261224-AB12CD" })).toBeVisible();
    await expect(table.getByRole("link", { name: "TP-20261224-EF34GH" })).toHaveCount(0);
    // The box keeps the status of the page it is on
    await expect(statusFilter.getByLabel("Estado")).toHaveValue("in_transit");

    await statusFilter.getByLabel("Estado").selectOption({ label: "Todos" });
    await statusFilter.getByRole("button", { name: "Filtrar" }).click();
    await expect(table.getByRole("link", { name: "TP-20261224-EF34GH" })).toBeVisible();
  });

  test("opens a freight by its code and shows history, chat and the delivery code", async ({
    page,
  }) => {
    await page.goto("/freights");
    await page.getByLabel("Abrir frete").fill("tp-20261224-ab12cd");
    await page.getByRole("button", { name: "Abrir" }).click();

    await expect(page).toHaveURL(/\/freights\/TP-20261224-AB12CD$/);
    const history = page.getByRole("list", { name: "Histórico de estados" });
    await expect(history.getByRole("listitem")).toHaveCount(3);
    await expect(history.getByText("Viagem iniciada")).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Chat do frete" }).getByText("A carga está no portão."),
    ).toBeVisible();

    await page.getByRole("link", { name: "Ver o código na caixa de saída" }).click();
    await expect(page).toHaveURL(/\/outbox\?to=%2B244923000444/);
    await expect(page.getByRole("article", { name: "SMS para +244923000444" })).toContainText(
      "482913",
    );
  });

  test("refuses a malformed code and answers for an unknown one", async ({ page }) => {
    await page.goto("/freights?ref=abc");
    await expect(
      page.getByText("Indica o código de seguimento (TP-...) ou o ID do frete.").first(),
    ).toBeVisible();

    await page.goto("/freights/TP-20261224-ZZZZZZ");
    await expect(page.getByText("Frete não encontrado")).toBeVisible();
  });
});
