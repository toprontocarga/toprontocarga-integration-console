import { test, expect } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled in playwright.config.ts)

test.describe("Visão geral", () => {
  test("shows the four APIs, the admin session and the environment", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Visão geral" })).toBeVisible();
    for (const name of ["Customer API", "Driver API", "Business API", "Admin API"]) {
      await expect(page.getByRole("group", { name })).toContainText("Operacional");
    }
    await expect(page.getByRole("group", { name: "Sessão admin ativa" })).toContainText(
      "consola@topronto.ao",
    );
    await expect(page.getByTitle("Ambiente: E2E")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Saúde das APIs: 4 de 4 operacionais, admin ativo" }),
    ).toBeVisible();
  });

  test("checks again on demand", async ({ page }) => {
    await page.goto("/");
    const firstCheck = await page.getByText(/Última verificação às/).textContent();

    await page.waitForTimeout(1_100);
    await page.getByRole("button", { name: "Verificar agora" }).click();

    await expect(page.getByText(/Última verificação às/)).not.toHaveText(firstCheck ?? "");
  });

  test("links every module; none is left coming soon", async ({ page }) => {
    await page.goto("/");

    const general = page.getByRole("navigation", { name: "Geral" });
    await expect(general.getByRole("link", { name: "Guias" })).toHaveAttribute("href", "/guides");
    await expect(page.getByText("Brevemente")).toHaveCount(0);
    const operations = page.getByRole("navigation", { name: "Operação" });
    await expect(operations.getByRole("link", { name: "Suporte" })).toHaveAttribute(
      "href",
      "/support",
    );
    const simulators = page.getByRole("navigation", { name: "Simuladores" });
    await expect(simulators.getByRole("link")).toHaveCount(2);
  });
});

test("liveness route answers without calling the backend", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: "ok" });
});
