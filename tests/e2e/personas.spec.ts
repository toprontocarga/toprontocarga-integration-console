import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). Its state lasts the whole run, so each
// test creates its own persona with a unique label.

test.describe("Personas", () => {
  test("creates a driver persona and finds it by kind", async ({ page }) => {
    const label = `Motorista E2E ${Date.now()}`;
    await page.goto("/");
    await page.getByRole("link", { name: "Personas", exact: true }).click();
    await expect(page).toHaveURL(/\/personas$/);

    const form = page.getByRole("form", { name: "Criar persona" });
    await form.getByRole("radio", { name: "Motorista" }).check();
    await form.getByLabel("Tipo de veículo").selectOption("camiao");
    await form.getByLabel("Etiqueta").fill(label);
    await form.getByRole("button", { name: "Criar persona" }).click();

    await expect(page.getByText(`Persona criada: ${label} (+244900`)).toBeVisible();
    await expect(page.getByRole("link", { name: "Abrir no simulador" })).toHaveAttribute(
      "href",
      /^\/simulators\/driver\?persona=[0-9a-f-]{36}$/,
    );
    const table = page.getByRole("table", { name: "Personas" });
    await expect(table.getByRole("link", { name: label, exact: true })).toBeVisible();

    const kinds = page.getByRole("navigation", { name: "Tipo de persona" });
    await kinds.getByRole("link", { name: "Clientes" }).click();
    await expect(page).toHaveURL(/kind=CUSTOMER/);
    await expect(
      table.getByRole("link", { name: "Cliente da consola", exact: true }),
    ).toBeVisible();
    await expect(table.getByRole("link", { name: label, exact: true })).toHaveCount(0);

    await kinds.getByRole("link", { name: "Motoristas" }).click();
    await expect(page).toHaveURL(/kind=DRIVER/);
    await page.getByRole("link", { name: `Usar ${label} no simulador` }).click();

    await expect(page).toHaveURL(/\/simulators\/driver\?persona=/);
    await expect(page.getByRole("heading", { name: "Motorista", exact: true })).toBeVisible();
    await expect(page.getByText("Sem viagem: aceita uma oferta para começar.")).toBeVisible();
  });

  test("refuses an account that is not a persona in the simulators", async ({ page }) => {
    await page.goto("/simulators/driver?persona=0f1e2d3c-0000-4000-8000-000000000002");

    // Next also renders an empty route announcer with role="alert"
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Esta conta não é uma persona de motorista da consola." }),
    ).toBeVisible();
  });
});
