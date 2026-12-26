import { expect, test as setup } from "@playwright/test";
import { E2E_STORAGE_STATE } from "../../playwright.config";
import { E2E_CONSOLE_USERS } from "../fixtures/console-users";

setup("entra na consola e guarda a sessão", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Utilizador").fill(E2E_CONSOLE_USERS.backend);
  await page.getByLabel("Senha", { exact: true }).fill(E2E_CONSOLE_USERS.password);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL("/");
  await page.context().storageState({ path: E2E_STORAGE_STATE });
});
