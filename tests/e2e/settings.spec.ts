import { expect, test } from "@playwright/test";

// MSW state is shared by the run: each test either leaves nothing behind or works from what it finds.

test.describe("Configurações", () => {
  test("saves an operational parameter from the menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Configurações" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Configurações" })).toBeVisible();

    const emergency = page.getByRole("form", { name: "Números de emergência" });
    const police = emergency.getByLabel("Número de emergência da Polícia Nacional / CISP");
    const next = (await police.inputValue()) === "112" ? "113" : "112";
    await police.fill(next);
    await emergency.getByRole("button", { name: "Gravar alterações" }).click();

    await expect(page.getByText("Parâmetros operacionais atualizados com sucesso.")).toBeVisible();
    await expect(emergency.getByText("Gravado na consola ou no backoffice")).toBeVisible();
    await expect(police).toHaveValue(next);
  });

  test("shows the backend refusal of a limit above the provider's", async ({ page }) => {
    await page.goto("/settings?tab=wallet-limits");

    const limits = page.getByRole("form", { name: "Limites da carteira Cliente" });
    await limits.getByLabel("Carregamento máximo").fill("5000000");
    await limits.getByRole("button", { name: /Gravar versão/ }).click();

    // Next's route announcer is also an alert: look for the form's own message
    await expect(
      page.getByRole("alert").filter({ hasText: "Acima do limite do provedor: depositMaxAoa." }),
    ).toBeVisible();
  });

  test("lists the catalogs the customer app receives, read-only", async ({ page }) => {
    await page.goto("/settings");
    await page
      .getByRole("navigation", { name: "Áreas de configuração" })
      .getByRole("link", { name: "Catálogos" })
      .click();

    const vehicles = page.getByRole("table", { name: "Tipos de veículo" });
    await expect(vehicles.getByRole("row", { name: /camiao/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Gravar/ })).toHaveCount(0);
  });
});
