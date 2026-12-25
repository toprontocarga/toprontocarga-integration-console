import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogFormAction } from "@/features/catalogs/components/catalog.types";
import {
  emptyValues,
  NEW_SHIPMENT_TYPE_FIELDS,
} from "@/features/catalogs/components/catalog-fields";
import { CatalogItemForm } from "@/features/catalogs/components/CatalogItemForm";
import { CatalogStateButton } from "@/features/catalogs/components/CatalogStateButton";
import { CompatibleVehicleTypesForm } from "@/features/catalogs/components/CompatibleVehicleTypesForm";
import { CouponForm } from "@/features/catalogs/components/CouponForm";
import { RequirementGroupForm } from "@/features/catalogs/components/RequirementGroupForm";
import type { CatalogChange, RequirementGroupView } from "@/features/catalogs/types";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

function lastForm(action: ReturnType<typeof vi.fn>): FormData {
  return action.mock.calls.at(-1)?.[1] as FormData;
}

function saved<T>(data: T, message = "Gravado.") {
  return vi.fn<CatalogFormAction<T>>().mockResolvedValue({ data, message });
}

beforeEach(() => {
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.warning).mockClear();
});

describe("CatalogItemForm", () => {
  it("stays off until a field changes, then sends the fields and clears a creation form", async () => {
    const action = saved({ code: "noturno" }, "Tipo de envio criado.");
    render(
      <CatalogItemForm
        action={action}
        fields={NEW_SHIPMENT_TYPE_FIELDS}
        initialValues={emptyValues(NEW_SHIPMENT_TYPE_FIELDS)}
        label="Novo tipo de envio"
        submitLabel="Criar tipo de envio"
        resetOnSuccess
      />,
    );
    const submit = screen.getByRole("button", { name: "Criar tipo de envio" });
    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Código"), "noturno");
    await userEvent.type(screen.getByLabelText("Nome"), "Noturno");
    await userEvent.click(submit);

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Tipo de envio criado."));
    expect(Object.fromEntries(lastForm(action).entries())).toEqual({
      code: "noturno",
      name: "Noturno",
      description: "",
    });
    expect(screen.getByLabelText("Código")).toHaveValue("");
  });

  it("shows the refusals under their fields and the general message", async () => {
    const action = vi.fn<CatalogFormAction<{ code: string }>>().mockResolvedValue({
      error: {
        code: ["Já existe um tipo de envio com o código 'urbano'."],
        general: ["Corrige os campos assinalados."],
      },
    });
    render(
      <CatalogItemForm
        action={action}
        fields={NEW_SHIPMENT_TYPE_FIELDS}
        initialValues={{ code: "urbano", name: "Urbano", description: "" }}
        label="Novo tipo de envio"
        submitLabel="Criar tipo de envio"
      />,
    );
    await userEvent.type(screen.getByLabelText("Nome"), " 2");
    await userEvent.click(screen.getByRole("button", { name: "Criar tipo de envio" }));

    expect(
      await screen.findByText("Já existe um tipo de envio com o código 'urbano'."),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Corrige os campos assinalados.");
    expect(screen.getByLabelText("Nome")).toHaveValue("Urbano 2");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("CatalogStateButton", () => {
  it("activates at once and shows each warning of the backend", async () => {
    const action = saved<CatalogChange>(
      { warnings: ["Camião sem documentos próprios."] },
      "Tipo de veículo ativo.",
    );
    render(<CatalogStateButton action={action} isActive={false} subject="Camião grua" />);

    await userEvent.click(screen.getByRole("button", { name: "Ativar: Camião grua" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Tipo de veículo ativo."));
    expect(toast.warning).toHaveBeenCalledWith("Camião sem documentos próprios.");
    expect(lastForm(action).get("confirm")).toBeNull();
  });

  it("asks first when the consequence is known, and sends the confirmation", async () => {
    const action = saved<CatalogChange>({ warnings: [] }, "Tipo de veículo inativo.");
    render(
      <CatalogStateButton
        action={action}
        isActive
        subject="Camião"
        deactivationWarning="É o único tipo de veículo ativo para: FTL."
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Desativar: Camião" }));
    expect(screen.getByText("É o único tipo de veículo ativo para: FTL.")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByText("É o único tipo de veículo ativo para: FTL.")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Desativar: Camião" }));
    await userEvent.click(screen.getByRole("button", { name: "Desativar mesmo assim: Camião" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Tipo de veículo inativo."));
    expect(lastForm(action).get("confirm")).toBe("true");
  });

  it("turns the backend's request for a confirmation into the confirmation step", async () => {
    const message = "O tipo de veículo 'camiao' é o único compatível ativo de: FTL.";
    const action = vi
      .fn<CatalogFormAction<CatalogChange>>()
      .mockResolvedValueOnce({ error: { confirm: [message], general: [message] } })
      .mockResolvedValueOnce({ error: { confirm: [message], general: [message] } });
    render(<CatalogStateButton action={action} isActive subject="Camião" />);

    await userEvent.click(screen.getByRole("button", { name: "Desativar: Camião" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desativar mesmo assim: Camião" })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByText(message)).toBeNull();

    // A new refusal is shown again
    await userEvent.click(screen.getByRole("button", { name: "Desativar: Camião" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("shows a refusal without confirmation under the button", async () => {
    const action = vi.fn<CatalogFormAction<CatalogChange>>().mockResolvedValue({
      error: { general: ["O código 'urbano' é usado pelo sistema e não pode ser desativado."] },
    });
    render(<CatalogStateButton action={action} isActive subject="Urbano" />);

    await userEvent.click(screen.getByRole("button", { name: "Desativar: Urbano" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O código 'urbano' é usado pelo sistema e não pode ser desativado.",
    );
  });
});

describe("CompatibleVehicleTypesForm", () => {
  it("drops the inactive vehicles, sends the ticked ones and shows the refusal", async () => {
    const action = vi.fn<CatalogFormAction<{ code: string }>>().mockResolvedValue({
      error: { vehicleTypeCodes: ["Só se podem escolher tipos de veículo ativos."] },
    });
    render(
      <CompatibleVehicleTypesForm
        action={action}
        options={[
          { code: "camiao", name: "Camião" },
          { code: "carrinha", name: "Carrinha" },
        ]}
        selected={["camiao", "moto"]}
        cargoName="FTL"
      />,
    );
    const submit = screen.getByRole("button", { name: "Gravar veículos compatíveis" });
    // "moto" is no longer an option: saving drops it
    expect(submit).toBeEnabled();
    expect(screen.getByRole("checkbox", { name: /Camião/ })).toBeChecked();

    await userEvent.click(screen.getByRole("checkbox", { name: /Carrinha/ }));
    await userEvent.click(submit);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Só se podem escolher tipos de veículo ativos.",
    );
    expect(lastForm(action).getAll("vehicleTypeCodes")).toEqual(["camiao", "carrinha"]);
  });

  it("stays off while the set is the saved one", async () => {
    render(
      <CompatibleVehicleTypesForm
        action={saved({ code: "FTL" })}
        options={[{ code: "camiao", name: "Camião" }]}
        selected={["camiao"]}
        cargoName="FTL"
      />,
    );
    const submit = screen.getByRole("button", { name: "Gravar veículos compatíveis" });
    expect(submit).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: /Camião/ }));
    expect(submit).toBeEnabled();
  });
});

describe("RequirementGroupForm", () => {
  const group: RequirementGroupView = {
    title: "Camião",
    vehicleTypeCode: "camiao",
    vehicleTypeIsActive: true,
    documents: [
      {
        documentTypeCode: "livrete",
        documentTypeName: "Livrete",
        isRequired: true,
        documentTypeIsActive: true,
      },
    ],
  };
  const documentTypes = [
    { code: "livrete", name: "Livrete" },
    { code: "passaporte", name: "Passaporte" },
  ];

  it("adds a document as mandatory or optional and sends the set", async () => {
    const action = saved<CatalogChange>({ warnings: ["Obrigatórios novos: passaporte."] });
    render(
      <RequirementGroupForm
        action={action}
        role="DRIVER"
        group={group}
        documentTypes={documentTypes}
      />,
    );
    const submit = screen.getByRole("button", { name: "Gravar documentos" });
    expect(submit).toBeDisabled();
    const [livreteRequired, passaporteRequired] = screen.getAllByRole("checkbox", {
      name: "Obrigatório",
    });
    expect(livreteRequired).toBeChecked();
    expect(passaporteRequired).toBeDisabled();

    await userEvent.click(screen.getByRole("checkbox", { name: /Passaporte/ }));
    expect(passaporteRequired).toBeChecked();
    await userEvent.click(livreteRequired!);
    await userEvent.click(submit);

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith("Obrigatórios novos: passaporte."),
    );
    const sent = lastForm(action);
    expect(sent.get("role")).toBe("DRIVER");
    expect(sent.get("vehicleTypeCode")).toBe("camiao");
    expect(sent.getAll("documents")).toEqual(["livrete", "passaporte"]);
    expect(sent.get("required:livrete")).toBeNull();
    expect(sent.get("required:passaporte")).toBe("on");
  });

  it("lets a set with inactive documents be saved without them and shows the refusal", async () => {
    const action = vi.fn<CatalogFormAction<CatalogChange>>().mockResolvedValue({
      error: { documents: ["O KYC do cliente precisa de pelo menos um tipo de documento ativo."] },
    });
    render(
      <RequirementGroupForm
        action={action}
        role="CUSTOMER"
        group={{
          title: "KYC do cliente",
          vehicleTypeCode: null,
          vehicleTypeIsActive: null,
          documents: [
            {
              documentTypeCode: "bilhete_antigo",
              documentTypeName: "Bilhete antigo",
              isRequired: true,
              documentTypeIsActive: false,
            },
          ],
        }}
        documentTypes={documentTypes}
      />,
    );

    expect(
      screen.getByText("Saem do conjunto ao gravar, porque estão inativos: Bilhete antigo."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Gravar documentos" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O KYC do cliente precisa de pelo menos um tipo de documento ativo.",
    );
    expect(lastForm(action).get("vehicleTypeCode")).toBe("");
  });
});

describe("CouponForm", () => {
  const initialValues = {
    code: "",
    description: "",
    visibility: false,
    segment: "ALL",
    discountType: "PERCENT",
    value: "",
    validFrom: "",
    validUntil: "",
    maxDiscountAoa: "",
    minOrderValueAoa: "",
    maxTotalUses: "",
    maxUsesPerCustomer: "",
    companyId: "",
    firstOrderOnly: false,
  };

  it("writes the code in capitals and has no value for free shipping", async () => {
    const action = saved({ code: "PORTES" }, "Cupão criado e ativo.");
    render(
      <CouponForm action={action} mode="create" initialValues={initialValues} label="Novo cupão" />,
    );

    await userEvent.type(screen.getByLabelText("Código"), "portes");
    expect(screen.getByLabelText("Código")).toHaveValue("PORTES");
    await userEvent.type(screen.getByLabelText("Percentagem (%)"), "10");

    await userEvent.selectOptions(screen.getByLabelText("Tipo de desconto"), "FREE_SHIPPING");
    const value = screen.getByLabelText("Valor");
    expect(value).toBeDisabled();
    expect(value).toHaveValue("");
    expect(
      screen.getByText("Sem valor: o desconto é o preço do frete, limitado pelo teto se houver."),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: "Só no primeiro pedido" }));
    await userEvent.click(screen.getByRole("button", { name: "Criar cupão" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cupão criado e ativo."));
    const sent = lastForm(action);
    expect(sent.get("code")).toBe("PORTES");
    expect(sent.get("discountType")).toBe("FREE_SHIPPING");
    // A disabled field is not sent
    expect(sent.get("value")).toBeNull();
    expect(sent.get("firstOrderOnly")).toBe("on");
    expect(screen.getByLabelText("Código")).toHaveValue("");
  });

  it("sends the description, the visibility and the segment", async () => {
    const action = saved({ code: "EMPRESAS" }, "Cupão criado e ativo.");
    render(
      <CouponForm action={action} mode="create" initialValues={initialValues} label="Novo cupão" />,
    );
    const segment = screen.getByLabelText("Segmento");
    expect(segment).toHaveValue("ALL");
    expect(screen.getByRole("option", { name: "Clientes particulares" })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Código"), "acme5");
    await userEvent.type(screen.getByLabelText("Descrição"), "5 % para a ACME");
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Visível na lista de cupões das apps" }),
    );
    // A company moves the segment to "Empresas", as the backend does
    await userEvent.type(
      screen.getByLabelText("Só para a empresa (id)"),
      "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f",
    );
    expect(segment).toHaveValue("COMPANIES");
    await userEvent.click(screen.getByRole("button", { name: "Criar cupão" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cupão criado e ativo."));
    const sent = lastForm(action);
    expect(sent.get("description")).toBe("5 % para a ACME");
    expect(sent.get("visibility")).toBe("on");
    expect(sent.get("segment")).toBe("COMPANIES");
    expect(sent.get("companyId")).toBe("6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f");
  });

  it("keeps a coupon private when the box is not ticked and shows a segment refusal", async () => {
    const action = vi.fn<CatalogFormAction<{ code: string }>>().mockResolvedValue({
      error: {
        segment: ["Um cupão de uma empresa específica é do segmento COMPANIES (empresas)."],
        general: ["Corrige os campos assinalados."],
      },
    });
    render(
      <CouponForm
        action={action}
        mode="edit"
        initialValues={{
          ...initialValues,
          value: "10",
          validFrom: "2026-01-01T00:00",
          validUntil: "2099-02-01T00:00",
          segment: "COMPANIES",
          companyId: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f",
        }}
        label="Editar ACME"
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("Segmento"), "INDIVIDUALS");
    await userEvent.click(screen.getByRole("button", { name: "Gravar alterações" }));

    expect(
      await screen.findByText(
        "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).",
      ),
    ).toBeInTheDocument();
    expect(lastForm(action).get("visibility")).toBeNull();
    expect(lastForm(action).get("segment")).toBe("INDIVIDUALS");
  });

  it("edits without the code and shows the backend issues under the fields", async () => {
    const action = vi.fn<CatalogFormAction<{ code: string }>>().mockResolvedValue({
      error: {
        validUntil: ["A data de fim já passou."],
        general: ["Corrige os campos assinalados."],
      },
    });
    render(
      <CouponForm
        action={action}
        mode="edit"
        initialValues={{
          ...initialValues,
          discountType: "FIXED",
          value: "500",
          validFrom: "2026-01-01T00:00",
          validUntil: "2026-02-01T00:00",
        }}
        label="Editar VELHO5"
      />,
    );
    expect(screen.queryByLabelText("Código")).toBeNull();
    expect(screen.getByLabelText("Valor (Kz inteiros)")).toHaveValue("500");

    await userEvent.clear(screen.getByLabelText("Valor (Kz inteiros)"));
    await userEvent.type(screen.getByLabelText("Valor (Kz inteiros)"), "700");
    await userEvent.click(screen.getByRole("button", { name: "Gravar alterações" }));

    expect(await screen.findByText("A data de fim já passou.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Corrige os campos assinalados.");
    expect(screen.getByLabelText("Valor (Kz inteiros)")).toHaveValue("700");
  });
});
