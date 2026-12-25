import { expect, test } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled): the fake starts with an open emergency,
// an incident in progress and a resolved one. The page only reads them (UC-ADM-16).

const EMERGENCY = "INC-2026-000301";
const RESOLVED = "INC-2026-000303";

test.describe("Incidentes", () => {
  test("filters the emergencies and opens one, read only", async ({ page }) => {
    await page.goto("/incidents");
    const list = page.getByRole("table", { name: "Incidentes" });
    await expect(list.getByRole("link", { name: RESOLVED })).toBeVisible();

    const filters = page.getByRole("form", { name: "Filtrar incidentes" });
    await filters.getByLabel("Emergência").selectOption("true");
    await filters.getByRole("button", { name: "Filtrar" }).click();
    await expect(page).toHaveURL(/emergency=true/);
    await expect(list.getByRole("link", { name: RESOLVED })).toHaveCount(0);

    await list.getByRole("link", { name: EMERGENCY }).click();
    await expect(page.getByText("Colisão ligeira na Avenida 21 de Janeiro.")).toBeVisible();
    await expect(page.getByRole("link", { name: "suporte", exact: true })).toHaveAttribute(
      "href",
      "/support",
    );
    await expect(page.getByRole("button", { name: /Assumir|Encerrar|Resolver/ })).toHaveCount(0);
  });
});
