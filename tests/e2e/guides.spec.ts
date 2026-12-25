import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled in playwright.config.ts)

test.describe("Guias", () => {
  test("opens from the menu on the customer team and switches to the driver team", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Geral" })
      .getByRole("link", { name: "Guias" })
      .click();

    await expect(page).toHaveURL(/\/guides$/);
    await expect(page.getByRole("heading", { level: 1, name: "Guias" })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "Guias por equipa" });
    await expect(tabs.getByRole("link", { name: "Equipa do cliente" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("article", { name: "Carregar a carteira" })).toBeVisible();

    await tabs.getByRole("link", { name: "Equipa do motorista" }).click();

    await expect(page).toHaveURL(/\?team=driver$/);
    await expect(page.getByRole("article", { name: "Responder no suporte" })).toBeVisible();
    await expect(page.getByRole("article", { name: "Carregar a carteira" })).toHaveCount(0);
    // The shared recipes stay on both tabs
    await expect(
      page.getByRole("article", { name: "Ler um código de SMS ou email" }),
    ).toBeVisible();
  });

  test("a step takes the team to the console page it names", async ({ page }) => {
    await page.goto("/guides?team=driver");

    await page
      .getByRole("article", { name: "Aprovar o motorista e o veículo" })
      .getByRole("link", { name: "Aprovações" })
      .first()
      .click();

    await expect(page).toHaveURL(/\/approvals\?queue=driver-kyc$/);
    await expect(page.getByRole("heading", { level: 1, name: "Aprovações" })).toBeVisible();
  });

  test("links the API reference of the four APIs and the Postman collection", async ({ page }) => {
    await page.goto("/guides");

    const docs = page.getByRole("region", { name: "Documentação das APIs" });
    for (const [name, host] of [
      ["Customer API", "api-customer"],
      ["Driver API", "api-driver"],
      ["Business API", "api-business"],
      ["Admin API", "api-admin"],
    ]) {
      await expect(docs.getByRole("link", { name })).toHaveAttribute(
        "href",
        `https://${host}.hml.toprontocarga.com/reference`,
      );
    }
    await expect(docs.getByRole("link", { name: "coleção Postman" })).toHaveAttribute(
      "href",
      /toprontocarga-backend\/blob\/develop\/postman_collection\.json$/,
    );
    const map = page.getByRole("region", { name: "Mapa da consola" });
    await expect(map.getByRole("link", { name: "Cliente simulado" })).toHaveAttribute(
      "href",
      "/simulators/customer",
    );
  });
});
