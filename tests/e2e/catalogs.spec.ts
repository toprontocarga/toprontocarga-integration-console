import { expect, test, type Page } from "@playwright/test";

// MSW state is shared by the run (and by reruns against the same server): what a test creates
// has a code of its own; refusals and cancelled confirmations leave nothing behind.
const run = Date.now().toString(36).slice(-6);

const catalog = (page: Page, section: string, extra = "") =>
  page.goto(`/settings?tab=catalog&catalog=${section}${extra}`);

/** The form's own message: Next's route announcer is also an alert. */
const formAlert = (page: Page, text: string) => page.getByRole("alert").filter({ hasText: text });

test.describe("Catálogos", () => {
  test("creates a vehicle type, which only activates after its tariff", async ({ page }) => {
    const code = `e2e_${run}`;
    const name = `Grua ${run}`;
    await catalog(page, "vehicle-types");

    await page.locator("summary", { hasText: "Novo tipo de veículo" }).click();
    const create = page.getByRole("form", { name: "Novo tipo de veículo" });
    await create.getByLabel("Código").fill(code);
    await create.getByLabel("Nome").fill(name);
    await create.getByLabel("Capacidade máxima (kg)").fill("5000");
    await create.getByRole("button", { name: "Criar tipo de veículo" }).click();
    await expect(page.getByText(/Tipo de veículo criado, inativo e sem tarifa/)).toBeVisible();

    const card = page.getByRole("article", { name });
    await expect(card.getByText("Defina a tarifa para o poder ativar.")).toBeVisible();
    await expect(card.getByRole("button", { name: `Ativar: ${name}` })).toHaveCount(0);

    await card.locator("summary", { hasText: "Tarifa" }).click();
    const tariff = card.getByRole("form", { name: `Tarifa de ${name}` });
    await tariff.getByLabel("Preço base (Kz)").fill("20000");
    await tariff.getByLabel("Preço por km (Kz)").fill("1500");
    await tariff.getByRole("button", { name: "Gravar tarifa" }).click();
    await expect(page.getByText(/Tarifa gravada/)).toBeVisible();
    await expect(card.getByText("20 000,00 Kz + 1 500,00 Kz/km")).toBeVisible();

    await card.getByRole("button", { name: `Ativar: ${name}` }).click();
    await expect(page.getByText("Tipo de veículo ativo.")).toBeVisible();
    await expect(card.getByText("Ativo", { exact: true })).toBeVisible();
  });

  test("asks before deactivating the only vehicle of a cargo type", async ({ page }) => {
    await catalog(page, "vehicle-types");
    const camiao = page.getByRole("article", { name: "Camião" });

    await camiao.getByRole("button", { name: "Desativar: Camião" }).click();
    await expect(camiao.getByText(/É o único tipo de veículo ativo para: FTL\./)).toBeVisible();
    await camiao.getByRole("button", { name: "Cancelar" }).click();

    await expect(camiao.getByRole("button", { name: "Desativar: Camião" })).toBeVisible();
    await expect(camiao.getByText("Ativo", { exact: true })).toBeVisible();
  });

  test("keeps the system codes and the customer KYC", async ({ page }) => {
    await catalog(page, "cargo-types");
    const medio = page.getByRole("article", { name: "Médio Porte" });
    await expect(medio.getByText("Usado pelo sistema")).toBeVisible();
    await expect(medio.getByRole("button", { name: /Desativar/ })).toHaveCount(0);

    await catalog(page, "document-types");
    await page.getByRole("button", { name: "Desativar: Passaporte" }).click();
    await expect(
      formAlert(page, "O KYC do cliente precisa de pelo menos um tipo de documento ativo."),
    ).toBeVisible();
  });

  test("edits the document sets per profile", async ({ page }) => {
    await catalog(page, "document-requirements");
    await expect(page.getByRole("article", { name: "Todos os motoristas" })).toBeVisible();
    await expect(
      page
        .getByRole("article", { name: "Camião" })
        .getByRole("listitem")
        .filter({ hasText: "Livrete" }),
    ).toBeVisible();

    await page
      .getByRole("navigation", { name: "Perfil" })
      .getByRole("link", { name: "Cliente (KYC)" })
      .click();
    const kyc = page.getByRole("article", { name: "KYC do cliente" });
    await kyc.locator("summary", { hasText: "Editar documentos" }).click();
    await kyc.getByRole("checkbox", { name: /Passaporte/ }).uncheck();
    await kyc.getByRole("button", { name: "Gravar documentos" }).click();

    await expect(
      formAlert(page, "O KYC do cliente precisa de pelo menos um documento."),
    ).toBeVisible();
  });

  test("creates, edits and deactivates a coupon; an expired one is not edited", async ({
    page,
  }) => {
    const code = `E2E-${run.toUpperCase()}`;
    await catalog(page, "coupons");

    const expired = page.getByRole("article", { name: "VELHO5" });
    await expect(
      expired.getByText("Expirado: já não se edita nem se ativa. Crie um cupão novo."),
    ).toBeVisible();
    await expect(expired.getByRole("button")).toHaveCount(0);

    // Uses and cost split by individual customers and companies (UC-ADM-17 step 4)
    const usage = page
      .getByRole("article", { name: "BEMVINDO10" })
      .getByRole("table", { name: "Utilizações de BEMVINDO10" });
    await expect(usage.getByRole("row", { name: /Total/ })).toContainText("3 750,50 Kz");

    await page.locator("summary", { hasText: "Novo cupão" }).click();
    const create = page.getByRole("form", { name: "Novo cupão" });
    await create.getByLabel("Código").fill(code.toLowerCase());
    await create.getByLabel("Descrição").fill("15 % para particulares");
    await create.getByRole("checkbox", { name: "Visível na lista de cupões das apps" }).check();
    await create.getByLabel("Segmento").selectOption("INDIVIDUALS");
    await create.getByLabel("Percentagem (%)").fill("15");
    await create.getByLabel("Fim (hora de Luanda)").fill("2099-12-31T23:59");
    await create.getByRole("button", { name: "Criar cupão" }).click();
    await expect(page.getByText("Cupão criado e ativo.")).toBeVisible();

    const card = page.getByRole("article", { name: code });
    await expect(card.getByText("Desconto: 15 %")).toBeVisible();
    // The same words are in the options of the closed edit form and in the usage table
    const badge = (text: string) =>
      card.locator("span").filter({ hasText: new RegExp(`^${text}$`) });
    await expect(badge("Na lista das apps")).toBeVisible();
    await expect(badge("Clientes particulares")).toBeVisible();
    await expect(card.locator("p", { hasText: "15 % para particulares" })).toBeVisible();

    await card.locator("summary", { hasText: "Editar condições" }).click();
    const edit = card.getByRole("form", { name: `Editar ${code}` });
    await edit.getByLabel("Percentagem (%)").fill("20");
    await edit.getByRole("checkbox", { name: "Visível na lista de cupões das apps" }).uncheck();
    await edit.getByRole("button", { name: "Gravar alterações" }).click();
    await expect(page.getByText(/Cupão atualizado/)).toBeVisible();
    await expect(card.getByText("Desconto: 20 %")).toBeVisible();
    await expect(badge("Só por código")).toBeVisible();

    await card.getByRole("button", { name: `Desativar: ${code}` }).click();
    await expect(page.getByText(/Cupão inativo/)).toBeVisible();
    await expect(card.getByRole("button", { name: `Ativar: ${code}` })).toBeVisible();
  });

  test("shows the urgency fee of each service level, read-only", async ({ page }) => {
    await catalog(page, "service-levels");

    const levels = page.getByRole("table", { name: "Níveis de serviço" });
    await expect(levels.getByRole("columnheader", { name: "Taxa de urgência" })).toBeVisible();
    await expect(levels.getByRole("row", { name: /same_day/ })).toContainText("1 500,00 Kz");
    await expect(levels.getByRole("row", { name: /instant/ })).toContainText("4 000,00 Kz");
    await expect(page.getByRole("form")).toHaveCount(0);
  });
});
