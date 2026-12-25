import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { CatalogView } from "@/features/catalogs/components/CatalogView";
import { adminCargoTypeListSchema } from "@/features/catalogs/schemas/cargo-type.schema";
import { adminCouponListSchema } from "@/features/catalogs/schemas/coupon.schema";
import { documentRequirementsSchema } from "@/features/catalogs/schemas/document-requirements.schema";
import { adminDocumentTypeListSchema } from "@/features/catalogs/schemas/document-type.schema";
import { serviceLevelsSchema } from "@/features/catalogs/schemas/service-level.schema";
import { adminShipmentTypeListSchema } from "@/features/catalogs/schemas/shipment-type.schema";
import { adminVehicleTypeListSchema } from "@/features/catalogs/schemas/vehicle-type.schema";
import type { CatalogSectionData, DocumentRequirementRole } from "@/features/catalogs/types";
import type { LoadResult } from "@/lib/api/load-result";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

/**
 * The sections' data from the MSW fake, read with the same schemas as the query. The query itself
 * (tested in node) reads server-only env vars, which jsdom refuses.
 */
async function fromBackend<T>(path: string, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  const response = await fetch(`http://backend.test/api/v1/${path}`);
  const body = (await response.json()) as { data: unknown };
  return { status: "ok", value: schema.parse(body.data) };
}

const vehicleTypes = () => fromBackend("admin/catalog/vehicle-types", adminVehicleTypeListSchema);
const documentTypes = () =>
  fromBackend("admin/catalog/document-types", adminDocumentTypeListSchema);
const failed = (message: string) => ({ status: "error", message }) as const;

async function requirementsData(
  role: DocumentRequirementRole,
): Promise<Extract<CatalogSectionData, { section: "document-requirements" }>> {
  return {
    section: "document-requirements",
    role,
    requirements: await fromBackend(
      `admin/catalog/document-requirements?role=${role}`,
      documentRequirementsSchema,
    ),
    documentTypes: await documentTypes(),
    vehicleTypes: role === "DRIVER" ? await vehicleTypes() : { status: "ok", value: [] },
  };
}

function card(name: string): HTMLElement {
  return screen.getByRole("article", { name });
}

describe("CatalogView", () => {
  it("shows the sub-tabs and the vehicle types with their tariff and actions", async () => {
    const result = await vehicleTypes();
    if (result.status !== "ok") throw new Error("no data");
    const draft = {
      ...result.value[0]!,
      code: "grua",
      name: "Grua",
      isActive: false,
      hasTariff: false,
      basePriceCents: 0,
      pricePerKmCents: 0,
    };
    render(
      <CatalogView
        data={{
          section: "vehicle-types",
          vehicleTypes: { status: "ok", value: [...result.value, draft] },
        }}
      />,
    );

    const tabs = screen.getByRole("navigation", { name: "Catálogos" });
    expect(within(tabs).getByRole("link", { name: "Cupões" })).toHaveAttribute(
      "href",
      "/settings?tab=catalog&catalog=coupons",
    );

    const camiao = card("Camião");
    expect(within(camiao).getByText("25 000,00 Kz + 2 200,00 Kz/km")).toBeInTheDocument();
    await userEvent.click(within(camiao).getByRole("button", { name: "Desativar: Camião" }));
    expect(
      within(camiao).getByText(/É o único tipo de veículo ativo para: FTL\./),
    ).toBeInTheDocument();

    const grua = card("Grua");
    expect(within(grua).getAllByText("Sem tarifa")).toHaveLength(2);
    expect(within(grua).getByText("Defina a tarifa para o poder ativar.")).toBeInTheDocument();
    expect(within(grua).queryByRole("button", { name: /Ativar/ })).toBeNull();
    expect(within(grua).getByRole("form", { name: "Tarifa de Grua" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Novo tipo de veículo" })).toBeInTheDocument();
  });

  it("keeps the system cargo types active and offers only active vehicles", async () => {
    const vehicles = await vehicleTypes();
    if (vehicles.status !== "ok") throw new Error("no data");
    const withInactiveMoto = vehicles.value.map((vehicle) =>
      vehicle.code === "moto" ? { ...vehicle, isActive: false } : vehicle,
    );
    render(
      <CatalogView
        data={{
          section: "cargo-types",
          cargoTypes: await fromBackend("admin/catalog/cargo-types", adminCargoTypeListSchema),
          vehicleTypes: { status: "ok", value: withInactiveMoto },
        }}
      />,
    );

    const medio = card("Médio Porte");
    expect(within(medio).getByText("Usado pelo sistema")).toBeInTheDocument();
    expect(within(medio).getByText("Qualquer veículo com capacidade")).toBeInTheDocument();
    expect(within(medio).queryByRole("button", { name: /Desativar/ })).toBeNull();

    const ftl = card("Carga Completa (FTL)");
    expect(within(ftl).getByText("Veículos: Camião")).toBeInTheDocument();
    const compatible = within(ftl).getByRole("form", {
      name: "Veículos compatíveis com Carga Completa (FTL)",
    });
    expect(
      within(compatible)
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("value")),
    ).toEqual(["carrinha", "camiao"]);
    expect(
      within(ftl).getByRole("button", { name: "Desativar: Carga Completa (FTL)" }),
    ).toBeInTheDocument();
  });

  it("shows the vehicle types that failed to load inside the compatible vehicles", async () => {
    render(
      <CatalogView
        data={{
          section: "cargo-types",
          cargoTypes: await fromBackend("admin/catalog/cargo-types", adminCargoTypeListSchema),
          vehicleTypes: failed("Sem acesso aos veículos."),
        }}
      />,
    );
    expect(screen.getAllByText("Sem acesso aos veículos.")).toHaveLength(2);
  });

  it("lets the inactive shipment types be activated, never the system ones deactivated", async () => {
    render(
      <CatalogView
        data={{
          section: "shipment-types",
          shipmentTypes: await fromBackend(
            "admin/catalog/shipment-types",
            adminShipmentTypeListSchema,
          ),
        }}
      />,
    );

    expect(
      within(card("Transporte Urbano")).queryByRole("button", { name: /Desativar/ }),
    ).toBeNull();
    const expresso = card("Expresso na cidade");
    expect(within(expresso).getByText("Inativo")).toBeInTheDocument();
    expect(
      within(expresso).getByText("Entrega no mesmo dia", { selector: "li" }),
    ).toBeInTheDocument();
    expect(
      within(expresso).getByRole("button", { name: "Ativar: Expresso na cidade" }),
    ).toBeInTheDocument();
  });

  it("describes what each document type needs and where it is used", async () => {
    render(
      <CatalogView data={{ section: "document-types", documentTypes: await documentTypes() }} />,
    );

    const bilhete = card("Bilhete de Identidade");
    expect(within(bilhete).getByText("Usado pelo sistema")).toBeInTheDocument();
    expect(within(bilhete).queryByRole("button", { name: /Desativar/ })).toBeNull();

    const carta = card("Carta de Condução");
    for (const fact of [
      "Frente e verso",
      "Com validade",
      "Com categoria de carta",
      "1 regra(s) de motorista",
    ]) {
      expect(within(carta).getByText(fact, { selector: "li" })).toBeInTheDocument();
    }
    expect(within(card("Passaporte")).getByText("Aceite no KYC do cliente")).toBeInTheDocument();
  });

  it("lists one driver set per vehicle type after the general one", async () => {
    render(<CatalogView data={await requirementsData("DRIVER")} />);

    const roles = screen.getByRole("navigation", { name: "Perfil" });
    expect(within(roles).getByRole("link", { name: "Cliente (KYC)" })).toHaveAttribute(
      "href",
      "/settings?tab=catalog&catalog=document-requirements&role=CUSTOMER",
    );
    expect(
      screen.getAllByRole("article").map((article) => article.getAttribute("aria-label")),
    ).toEqual(["Todos os motoristas", "Motorizada", "Carrinha", "Camião"]);
    expect(
      within(card("Todos os motoristas")).getByText("Bilhete de Identidade, Carta de Condução"),
    ).toBeInTheDocument();
    expect(within(card("Carrinha")).getByText("Sem documentos")).toBeInTheDocument();
    expect(within(card("Camião")).getByText("Livrete", { selector: "li" })).toBeInTheDocument();
  });

  it("shows only the KYC set for customers, and a failing read in its place", async () => {
    const { unmount } = render(<CatalogView data={await requirementsData("CUSTOMER")} />);
    expect(
      screen.getAllByRole("article").map((article) => article.getAttribute("aria-label")),
    ).toEqual(["KYC do cliente"]);
    unmount();

    render(
      <CatalogView
        data={{ ...(await requirementsData("DRIVER")), documentTypes: failed("Sem permissão.") }}
      />,
    );
    expect(
      screen.getByText("Não foi possível carregar os documentos exigidos"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("shows the coupons by code and no editing for an expired one", async () => {
    render(
      <CatalogView
        data={{
          section: "coupons",
          coupons: await fromBackend("admin/catalog/coupons", adminCouponListSchema),
          readAt: Date.now(),
        }}
      />,
    );

    const bemvindo = card("BEMVINDO10");
    for (const fact of [
      "Desconto: 10 %",
      "3 de 100 utilizações",
      "Desconto até 1 500,00 Kz",
      "Só no primeiro pedido",
    ]) {
      expect(within(bemvindo).getByText(fact, { selector: "li" })).toBeInTheDocument();
    }
    expect(within(bemvindo).getByText("Disponível")).toBeInTheDocument();
    expect(within(bemvindo).getByText("Na lista das apps")).toBeInTheDocument();
    // The select of the edit form has the same label as an option
    expect(
      within(bemvindo).getByText("Todos os clientes", { ignore: "option" }),
    ).toBeInTheDocument();
    expect(
      within(bemvindo).getByText("10 % no primeiro frete, até 1 500 Kz", { selector: "p" }),
    ).toBeInTheDocument();
    const usage = within(bemvindo).getByRole("table", { name: "Utilizações de BEMVINDO10" });
    // Intl separates thousands and the currency with non-breaking spaces
    expect(
      within(usage)
        .getAllByRole("row")
        .map((row) => row.textContent?.replace(/\s/g, " ")),
    ).toEqual([
      "Quem usouUtilizaçõesCusto (desconto dado)",
      "Clientes particulares22 250,50 Kz",
      "Empresas11 500,00 Kz",
      "Total33 750,50 Kz",
    ]);
    expect(within(bemvindo).getByRole("form", { name: "Editar BEMVINDO10" })).toBeInTheDocument();
    expect(
      within(bemvindo).getByRole("button", { name: "Desativar: BEMVINDO10" }),
    ).toBeInTheDocument();

    const velho = card("VELHO5");
    expect(within(velho).getByText("Só por código")).toBeInTheDocument();
    expect(
      within(velho).getByText("Expirado: já não se edita nem se ativa. Crie um cupão novo."),
    ).toBeInTheDocument();
    expect(within(velho).queryByRole("form")).toBeNull();
    expect(within(velho).queryByRole("button")).toBeNull();
    expect(screen.getByRole("form", { name: "Novo cupão" })).toBeInTheDocument();
  });

  it("says when the backend does not split the coupon uses yet", async () => {
    const result = await fromBackend("admin/catalog/coupons", adminCouponListSchema);
    if (result.status !== "ok") throw new Error("no data");
    const [first] = result.value;
    render(
      <CatalogView
        data={{
          section: "coupons",
          coupons: { status: "ok", value: [{ ...first!, usage: null }] },
          readAt: Date.now(),
        }}
      />,
    );
    expect(
      screen.getByText(
        "Este backend ainda não separa as utilizações e o custo por particulares e empresas.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("shows the fixed service levels with their urgency fee, read-only", async () => {
    render(
      <CatalogView
        data={{
          section: "service-levels",
          serviceLevels: await fromBackend("customer/pricing/catalog", serviceLevelsSchema),
        }}
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Níveis de serviço" })).getAllByRole(
      "row",
    );
    // Intl separates thousands and the currency with non-breaking spaces
    expect(rows.map((row) => row.textContent?.replace(/\s/g, " "))).toEqual([
      "CódigoNomeTaxa de urgência",
      "regularRegular0,00 Kz",
      "same_dayMesmo Dia1 500,00 Kz",
      "expressExpress2 500,00 Kz",
      "instantInstantâneo4 000,00 Kz",
    ]);
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("says when an older backend sends no urgency fee", () => {
    render(
      <CatalogView
        data={{
          section: "service-levels",
          serviceLevels: {
            status: "ok",
            value: [{ code: "REGULAR", name: "Regular", urgencyFeeCents: null }],
          },
        }}
      />,
    );
    expect(screen.getByRole("row", { name: /REGULAR/ })).toHaveTextContent("Não indicada");
  });

  it.each([
    [
      "vehicle-types",
      { section: "vehicle-types", vehicleTypes: failed("x") },
      "Não foi possível carregar os tipos de veículo",
    ],
    [
      "shipment-types",
      { section: "shipment-types", shipmentTypes: failed("x") },
      "Não foi possível carregar os tipos de envio",
    ],
    [
      "document-types",
      { section: "document-types", documentTypes: failed("x") },
      "Não foi possível carregar os tipos de documento",
    ],
    [
      "service-levels",
      { section: "service-levels", serviceLevels: failed("x") },
      "Não foi possível carregar os níveis de serviço",
    ],
    [
      "cargo-types",
      { section: "cargo-types", cargoTypes: failed("x"), vehicleTypes: failed("x") },
      "Não foi possível carregar os tipos de carga",
    ],
  ] as const)("shows a failing read of %s with its message", (_section, data, title) => {
    render(<CatalogView data={data} />);
    expect(screen.getByText(title)).toBeInTheDocument();
  });
});
