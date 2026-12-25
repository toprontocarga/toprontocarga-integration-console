// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { createPersona } from "../actions/create-persona";
import { getVehicleTypeOptions, listPersonas } from "../queries/list-personas";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
  vi.spyOn(logger, "error").mockImplementation(() => {});
});

describe("listPersonas", () => {
  it("lists the personas newest first", async () => {
    const result = await listPersonas();

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.personas.map((persona) => persona.userId)).toEqual([
      MOCK_PERSONAS.driver.userId,
      MOCK_PERSONAS.customer.userId,
    ]);
    expect(result.personas[0]?.driver).toEqual({
      status: "OFFLINE",
      vehicleTypeCodes: ["moto"],
      position: { lat: -8.8383, lng: 13.2344 },
    });
  });

  it("filters by kind", async () => {
    const result = await listPersonas("CUSTOMER");

    expect(result).toMatchObject({ status: "ok", personas: [{ kind: "CUSTOMER" }] });
  });

  it("reports the dev tools being off", async () => {
    server.use(
      http.get("*/api/v1/admin/dev/personas", () =>
        problem(
          404,
          "DEV_TOOLS_DISABLED",
          "A consola de integração não está disponível neste ambiente.",
        ),
      ),
    );

    expect(await listPersonas()).toEqual({
      status: "error",
      message: "A consola de integração não está disponível neste ambiente.",
    });
  });
});

describe("getVehicleTypeOptions", () => {
  it("reads the vehicle types of the catalog", async () => {
    expect(await getVehicleTypeOptions()).toEqual([
      { code: "moto", name: "Motorizada", maxCapacityKg: 100 },
      { code: "camiao", name: "Camião", maxCapacityKg: 30000 },
    ]);
  });

  it("falls back to an empty list when the catalog fails", async () => {
    server.use(
      http.get("*/api/v1/customer/pricing/catalog", () => problem(500, "INTERNAL", "Erro.")),
    );

    expect(await getVehicleTypeOptions()).toEqual([]);
    expect(logger.warn).toHaveBeenCalled();
  });
});

describe("createPersona", () => {
  it("creates a driver persona and refreshes the list", async () => {
    const result = await createPersona(
      null,
      form({
        kind: "DRIVER",
        label: "Motorista camião Viana",
        vehicleTypeCode: "camiao",
        lat: "-8.9",
        lng: "13.35",
      }),
    );

    expect(result.error).toBeUndefined();
    expect(result.data).toMatchObject({
      kind: "DRIVER",
      label: "Motorista camião Viana",
      driver: { vehicleTypeCodes: ["camiao"], position: { lat: -8.9, lng: 13.35 } },
    });
    expect(result.message).toMatch(/^Persona criada: Motorista camião Viana \(\+244900\d{6}\)\.$/);
    expect(revalidatePath).toHaveBeenCalledWith("/personas");
    const list = await listPersonas("DRIVER");
    expect(list.status === "ok" && list.personas[0]?.label).toBe("Motorista camião Viana");
  });

  it("gives a customer the default 500 000 Kz", async () => {
    const result = await createPersona(null, form({ kind: "CUSTOMER" }));

    expect(result.data?.wallet).toEqual({ status: "ACTIVE", balanceCents: 50_000_000 });
    expect(result.data?.driver).toBeNull();
  });

  it("shows the field errors without calling the backend", async () => {
    const result = await createPersona(null, form({ kind: "DRIVER", lng: "13.2" }));

    expect(result.error?.lat).toEqual(["Indica a latitude e a longitude, ou nenhuma."]);
  });

  it("passes on the backend's refusal", async () => {
    const result = await createPersona(
      null,
      form({ kind: "DRIVER", vehicleTypeCode: "helicoptero" }),
    );

    expect(result.error?.general?.[0]).toBe(
      'O tipo de veículo "helicoptero" não existe ou está inativo.',
    );
  });
});
