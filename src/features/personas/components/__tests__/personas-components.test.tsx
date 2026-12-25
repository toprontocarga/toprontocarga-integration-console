import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildPersona } from "@/tests/fixtures/persona";
import type { Persona } from "@/features/personas/types";
import { CreatePersonaForm } from "../CreatePersonaForm";
import { PersonaTable } from "../PersonaTable";
import { PersonasView } from "../PersonasView";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type CreateAction = (
  previous: ActionState<Persona>,
  formData: FormData,
) => Promise<ActionResult<Persona>>;

const VEHICLE_TYPES = [
  { code: "moto", name: "Motorizada", maxCapacityKg: 100 },
  { code: "camiao", name: "Camião", maxCapacityKg: 30000 },
];

function submittedFields(action: ReturnType<typeof vi.fn>) {
  const formData = action.mock.calls.at(-1)?.[1] as FormData;
  return Object.fromEntries(formData.entries());
}

describe("CreatePersonaForm", () => {
  it("shows the vehicle and position only for a driver", async () => {
    render(<CreatePersonaForm action={vi.fn<CreateAction>()} vehicleTypes={VEHICLE_TYPES} />);

    expect(screen.queryByLabelText("Tipo de veículo")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Motorista" }));

    const vehicle = screen.getByLabelText("Tipo de veículo");
    expect(
      within(vehicle).getByRole("option", { name: /^Camião \(até 30.000 kg\)$/ }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Latitude")).toHaveAttribute("placeholder", "-8.8383");
  });

  it("takes the vehicle code as text when the catalog is unavailable", async () => {
    render(<CreatePersonaForm action={vi.fn<CreateAction>()} vehicleTypes={[]} />);

    await userEvent.click(screen.getByRole("radio", { name: "Motorista" }));

    expect(screen.getByLabelText("Tipo de veículo (código)")).toHaveAttribute(
      "placeholder",
      "carro",
    );
  });

  it("creates the persona and links to its simulator", async () => {
    const persona = buildPersona({ label: "Motorista camião Viana" });
    const action = vi.fn<CreateAction>().mockResolvedValue({
      data: persona,
      message: "Persona criada: Motorista camião Viana (+244900000151).",
    });
    render(<CreatePersonaForm action={action} vehicleTypes={VEHICLE_TYPES} />);

    await userEvent.click(screen.getByRole("radio", { name: "Motorista" }));
    await userEvent.selectOptions(screen.getByLabelText("Tipo de veículo"), "camiao");
    await userEvent.type(screen.getByLabelText("Etiqueta"), "Motorista camião Viana");
    await userEvent.click(screen.getByRole("button", { name: "Criar persona" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Persona criada: Motorista camião Viana (+244900000151).",
      ),
    );
    expect(submittedFields(action)).toMatchObject({
      kind: "DRIVER",
      vehicleTypeCode: "camiao",
      label: "Motorista camião Viana",
    });
    expect(await screen.findByRole("link", { name: "Abrir no simulador" })).toHaveAttribute(
      "href",
      `/simulators/driver?persona=${persona.userId}`,
    );
    // Ready for the next driver: the kind stays and agrees with the fields shown
    expect(screen.getByRole("radio", { name: "Motorista" })).toBeChecked();
    expect(screen.getByLabelText("Tipo de veículo")).toBeInTheDocument();
  });

  it("shows the backend refusal", async () => {
    const action = vi.fn<CreateAction>().mockResolvedValue({
      error: { general: ["O catálogo base ainda não foi carregado."] },
    });
    render(<CreatePersonaForm action={action} vehicleTypes={VEHICLE_TYPES} />);

    await userEvent.click(screen.getByRole("button", { name: "Criar persona" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O catálogo base ainda não foi carregado.",
    );
  });
});

describe("PersonaTable", () => {
  it("shows each persona with its simulator and its messages", () => {
    const driver = buildPersona();
    const customer = buildPersona({ kind: "CUSTOMER" });
    render(<PersonaTable personas={[driver, customer]} />);

    const rows = within(screen.getByRole("table", { name: "Personas" })).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("Motorista moto da consola");
    expect(rows[1]).toHaveTextContent("moto");
    expect(rows[1]).toHaveTextContent("-8.83830, 13.23440");
    expect(
      screen.getByRole("link", { name: "Usar Motorista moto da consola no simulador" }),
    ).toHaveAttribute("href", `/simulators/driver?persona=${driver.userId}`);
    expect(screen.getByRole("link", { name: "Mensagens de Cliente da consola" })).toHaveAttribute(
      "href",
      "/outbox?to=%2B244900000150",
    );
    expect(screen.getByRole("link", { name: "Cliente da consola" })).toHaveAttribute(
      "href",
      `/users/${customer.userId}`,
    );
  });
});

describe("PersonasView", () => {
  it("explains an empty list and points to the form", () => {
    render(<PersonasView result={{ status: "ok", personas: [] }} vehicleTypes={VEHICLE_TYPES} />);

    expect(screen.getByRole("form", { name: "Criar persona" })).toBeInTheDocument();
    expect(screen.getByText("Sem personas")).toBeInTheDocument();
  });

  it("shows the error of the list", () => {
    render(
      <PersonasView
        kind="DRIVER"
        result={{
          status: "error",
          message: "A consola de integração não está disponível neste ambiente.",
        }}
        vehicleTypes={[]}
      />,
    );

    expect(
      screen.getByText("A consola de integração não está disponível neste ambiente."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Motoristas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
