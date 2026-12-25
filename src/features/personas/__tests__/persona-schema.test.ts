import { describe, expect, it } from "vitest";
import { createPersonaFormSchema, personaSchema } from "../schemas/persona.schema";
import {
  parsePersonaKind,
  personaName,
  personaOption,
  personasHref,
  personaSimulatorHref,
} from "../utils";
import { buildPersona } from "@/tests/fixtures/persona";

describe("personaSchema", () => {
  it("reads the wallet in cents with the status in uppercase", () => {
    const persona = personaSchema.parse({
      userId: "u-1",
      kind: "CUSTOMER",
      label: null,
      firstName: "Paula",
      lastName: "Persona",
      phone: "+244900000150",
      email: null,
      createdAt: "2026-12-24T09:30:00.000Z",
      wallet: { status: "active", balance: 15000.5 },
      driver: null,
    });

    expect(persona.wallet).toEqual({ status: "ACTIVE", balanceCents: 1_500_050 });
  });
});

describe("createPersonaFormSchema", () => {
  it("accepts an empty form: the backend fills the rest", () => {
    expect(createPersonaFormSchema.parse({ kind: "CUSTOMER" })).toEqual({ kind: "CUSTOMER" });
  });

  it("drops the vehicle and the position of a customer", () => {
    const input = createPersonaFormSchema.parse({
      kind: "CUSTOMER",
      initialBalanceAoa: "250000",
      vehicleTypeCode: "moto",
      lat: "-8.8",
      lng: "13.2",
    });

    expect(input).toEqual({ kind: "CUSTOMER", initialBalanceAoa: 250000 });
  });

  it("sends the driver's vehicle and position as the backend expects", () => {
    const input = createPersonaFormSchema.parse({
      kind: "DRIVER",
      firstName: "Duarte",
      label: "Motorista camião Viana",
      vehicleTypeCode: "camiao",
      lat: "-8.9",
      lng: "13.35",
    });

    expect(input).toEqual({
      kind: "DRIVER",
      firstName: "Duarte",
      label: "Motorista camião Viana",
      vehicleTypeCode: "camiao",
      position: { lat: -8.9, lng: 13.35 },
    });
  });

  it.each([
    [{ kind: "DRIVER", lat: "-8.9" }, "lat", "Indica a latitude e a longitude, ou nenhuma."],
    [
      { kind: "CUSTOMER", initialBalanceAoa: "10.5" },
      "initialBalanceAoa",
      "Indica o saldo em kwanzas, sem casas decimais.",
    ],
    [
      { kind: "CUSTOMER", initialBalanceAoa: "20000000" },
      "initialBalanceAoa",
      "O saldo inicial vai até 10 000 000 Kz.",
    ],
    [{ kind: "CUSTOMER", firstName: "A" }, "firstName", "O nome deve ter pelo menos 2 caracteres."],
    [{ kind: "PARTNER" }, "kind", "Escolhe cliente ou motorista."],
  ])("refuses %o", (form, field, message) => {
    const result = createPersonaFormSchema.safeParse(form);

    expect(result.success).toBe(false);
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: [field], message }),
    );
  });
});

describe("persona utils", () => {
  it("parses the kind tab and builds the links", () => {
    expect(parsePersonaKind("driver")).toBe("DRIVER");
    expect(parsePersonaKind("admin")).toBeUndefined();
    expect(personasHref("CUSTOMER")).toBe("/personas?kind=CUSTOMER");
    expect(personasHref()).toBe("/personas");
  });

  it("names the persona by its label and sends it to its simulator", () => {
    const driver = buildPersona();
    const customer = buildPersona({ kind: "CUSTOMER", label: null });

    expect(personaName(driver)).toBe("Motorista moto da consola");
    expect(personaName(customer)).toBe("Paula Persona");
    expect(personaSimulatorHref(driver)).toBe(`/simulators/driver?persona=${driver.userId}`);
    expect(personaSimulatorHref(customer)).toBe(`/simulators/customer?persona=${customer.userId}`);
    expect(personaOption(customer)).toEqual({
      value: customer.userId,
      label: "Paula Persona · +244900000150",
    });
  });
});
