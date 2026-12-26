import { expect, test } from "@playwright/test";
import { E2E_CONSOLE_USERS } from "../fixtures/console-users";

// These start logged out
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Login da consola", () => {
  test("sem sessão, uma página leva ao login e volta a ela depois de entrar", async ({ page }) => {
    await page.goto("/personas");
    await expect(page).toHaveURL("/login?next=%2Fpersonas");
    await expect(page.getByRole("heading", { name: "Consola de integração" })).toBeVisible();

    await page.getByLabel("Utilizador").fill(E2E_CONSOLE_USERS.customerTeam);
    await page.getByLabel("Senha", { exact: true }).fill(E2E_CONSOLE_USERS.password);
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL("/personas");
    await expect(page.getByRole("banner")).toContainText(E2E_CONSOLE_USERS.customerTeam);
  });

  test("uma senha errada é recusada sem dizer se o utilizador existe", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Utilizador").fill(E2E_CONSOLE_USERS.customerTeam);
    await page.getByLabel("Senha", { exact: true }).fill("senha-errada");
    await page.getByRole("button", { name: "Entrar" }).click();

    // Scoped to the form: Next's route announcer is also role="alert"
    await expect(page.locator("form").getByRole("alert")).toHaveText(
      "Utilizador ou senha incorretos.",
    );
    await expect(page).toHaveURL("/login");
    await expect(page.getByLabel("Utilizador")).toHaveValue(E2E_CONSOLE_USERS.customerTeam);
  });

  test("sair termina a sessão", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Utilizador").fill(E2E_CONSOLE_USERS.backend);
    await page.getByLabel("Senha", { exact: true }).fill(E2E_CONSOLE_USERS.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL("/login");

    await page.goto("/outbox");
    await expect(page).toHaveURL("/login?next=%2Foutbox");
  });

  test("as rotas da API respondem 401 sem sessão; a saúde da consola fica aberta", async ({
    request,
  }) => {
    const outbox = await request.get("/api/outbox");
    expect(outbox.status()).toBe(401);
    expect(await outbox.json()).toEqual({
      message: "A tua sessão na consola terminou. Entra de novo.",
    });

    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
  });
});
