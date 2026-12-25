import { expect, test, type Page } from "@playwright/test";

// The backend is answered by MSW (API_MOCKING=enabled): the customer and driver routes the
// personas call keep state for the whole run, so each test creates its own driver persona.

const CUSTOMER = "0f1e2d3c-0000-4000-8000-000000000050";
const SEEDED_DRIVER = "0f1e2d3c-0000-4000-8000-000000000051";

async function createTruckDriver(page: Page): Promise<string> {
  await page.goto("/personas");
  const form = page.getByRole("form", { name: "Criar persona" });
  await form.getByRole("radio", { name: "Motorista" }).check();
  await form.getByLabel("Tipo de veículo").selectOption("camiao");
  await form.getByLabel("Etiqueta").fill(`Camião E2E ${Date.now()}`);
  await form.getByRole("button", { name: "Criar persona" }).click();

  const link = page.getByRole("link", { name: "Abrir no simulador" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  return new URL(href ?? "", "http://console.test").searchParams.get("persona") ?? "";
}

test.describe("Simuladores", () => {
  test("a heavy freight from the customer's order to the delivery and both ratings", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const driverId = await createTruckDriver(page);

    // The customer persona orders a freight made for that driver
    await page.goto(`/simulators/customer?persona=${CUSTOMER}&driver=${driverId}`);
    await expect(page.getByText("Camião", { exact: false }).first()).toBeVisible();
    await page
      .getByRole("form", { name: "Criar frete como cliente" })
      .getByRole("button", { name: "Cotar e criar frete" })
      .click();
    await expect(page).toHaveURL(/freight=TP-\d{8}-[A-F0-9]{6}/);
    const trackingCode = new URL(page.url()).searchParams.get("freight") ?? "";
    await expect(page.getByText("À procura de motorista")).toBeVisible();

    // The driver goes online, gets the offer and accepts it
    await page.goto(`/simulators/driver?persona=${driverId}`);
    await page.getByRole("button", { name: "Ficar online" }).click();
    await expect(
      page.getByRole("list", { name: "Ofertas de frete" }).getByText(trackingCode),
    ).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: `Aceitar o frete ${trackingCode}` }).click();

    // The trip, with the GPS of the first leg played from this tab
    const steps = page.getByRole("list", { name: "Etapas da viagem" });
    await steps.getByRole("button", { name: "Ir para a recolha" }).click();
    const gps = page.getByRole("region", { name: "GPS até à recolha" });
    await gps.getByLabel("Duração do trajeto").selectOption("15");
    await gps.getByRole("button", { name: "Conduzir até à recolha" }).click();
    await expect(gps.getByText(/^Ponto [1-5] de 5/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Trajeto até à recolha concluído.")).toBeVisible({
      timeout: 30_000,
    });

    await steps.getByRole("button", { name: "Registar a chegada" }).click();
    await steps.getByRole("button", { name: "Prova de recolha" }).click();
    await steps.getByRole("button", { name: "Iniciar viagem" }).click();

    // Heavy freight: the delivery code comes from the outbox, already filled in
    const delivery = page.getByRole("form", { name: "Prova de entrega" });
    await expect(delivery.getByLabel("Código de entrega")).toHaveValue(/^\d{6}$/);
    await delivery.getByRole("button", { name: "Entregar" }).click();
    await expect(page.getByText("Entrega registada com sucesso.")).toBeVisible();

    await page
      .getByRole("form", { name: "Avaliar o cliente" })
      .getByRole("button", { name: "Avaliar o cliente" })
      .click();
    await expect(page.getByText("Cliente avaliado com 5 estrela(s).")).toBeVisible();

    // Back as the customer: receipt and rating
    await page.goto(`/simulators/customer?persona=${CUSTOMER}&freight=${trackingCode}`);
    await page.getByRole("button", { name: "Confirmar receção" }).click();
    await expect(page.getByText("Receção confirmada. O serviço está concluído.")).toBeVisible();
    await page
      .getByRole("form", { name: "Avaliar o motorista" })
      .getByRole("button", { name: "Avaliar o motorista" })
      .click();
    await expect(page.getByText("Motorista avaliado com 5 estrela(s).")).toBeVisible();

    // The freight screen shows the whole trip
    await page.goto(`/freights/${trackingCode}`);
    const history = page.getByRole("list", { name: "Histórico de estados" });
    await expect(history.getByRole("listitem")).toHaveCount(7);
  });

  test("starts and stops the backend's driver bot", async ({ page }) => {
    await page.goto(`/simulators/driver?persona=${SEEDED_DRIVER}`);

    const start = page.getByRole("form", { name: "Pôr o bot a conduzir" });
    await start.getByLabel("Segundos por trajeto").fill("20");
    await start.getByRole("button", { name: "Pôr o bot a conduzir" }).click();
    await expect(page.getByText("Bot à espera da primeira oferta.")).toBeVisible();

    const runs = page.getByRole("list", { name: "Simulações do bot" });
    await expect(runs.getByText("A conduzir", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Parar o bot" }).click();

    await expect(page.getByText("Bot motorista parado.")).toBeVisible();
    // Earlier runs of the same server stay in the list: only the running one must be gone
    await expect(runs.getByText("Parado", { exact: true }).first()).toBeVisible();
    await expect(runs.getByText("A conduzir", { exact: true })).toHaveCount(0);
    await expect(start).toBeVisible();
  });
});
