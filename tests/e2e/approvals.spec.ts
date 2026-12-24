import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled). Its state is shared by the whole run,
// so these tests only take decisions that can be repeated.

test.describe("Aprovações", () => {
  test("opens from the menu on the customer KYC queue", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Contas" })
      .getByRole("link", { name: "Aprovações" })
      .click();

    await expect(page.getByRole("heading", { level: 1, name: "Aprovações" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^KYC de clientes/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("button", { name: "Aprovar: KYC de Ana Lopes" })).toBeVisible();
  });

  test("rejects a vehicle with a reason; the vehicle stays to verify", async ({ page }) => {
    await page.goto("/approvals?queue=vehicles");

    await page.getByRole("button", { name: "Recusar: veículo LD-12-34-AB" }).click();
    await page.getByLabel("Motivo da recusa").fill("Fotos da matrícula ilegíveis");
    await page.getByRole("button", { name: "Confirmar recusa" }).click();

    await expect(
      page.getByText("Verificação recusada: o veículo continua por verificar."),
    ).toBeVisible();
    await expect(page.getByText("LD-12-34-AB")).toBeVisible();
  });

  test("finds a driver and asks to justify a duplicate ID card", async ({ page }) => {
    await page.goto("/approvals?queue=driver-kyc");

    await page
      .getByRole("searchbox", { name: "Telefone, email ou ID do motorista" })
      .fill("923000333");
    await page.getByRole("button", { name: "Procurar" }).click();

    await expect(page).toHaveURL(/queue=driver-kyc/);
    await expect(page.getByText("BI repetido noutra conta")).toBeVisible();
    await page.getByRole("button", { name: "Aprovar: KYC de Carla Neto" }).click();
    await expect(page.getByLabel("Justificação (BI repetido)")).toBeVisible();
  });
});
