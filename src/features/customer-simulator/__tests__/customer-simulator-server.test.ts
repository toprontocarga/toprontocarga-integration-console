// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_FREIGHTS, MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { confirmReceipt, sendCustomerChatMessage } from "../actions/customer-trip";
import { createSimulatedFreight } from "../actions/create-freight";
import {
  findTargetDriver,
  getCustomerTrip,
  listPersonaFreights,
} from "../queries/get-customer-simulation";

const CUSTOMER = MOCK_PERSONAS.customer.userId;

function form(fields: Record<string, string | number>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
  return data;
}

const ORDER = {
  pickupLat: -8.8351,
  pickupLng: 13.2376,
  pickupStreet: "Rua Rainha Ginga",
  pickupReference: "Em frente ao banco",
  dropoffLat: -8.8542,
  dropoffLng: 13.2567,
  dropoffStreet: "Avenida Revolução de Outubro",
  dropoffReference: "Junto à farmácia",
  description: "Caixas de teste",
  weightKg: 20,
  vehicleTypeCode: "moto",
  recipientName: "Carlos Dias",
  recipientPhone: "923999888",
};

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("findTargetDriver", () => {
  it("finds a driver persona by phone, with its position and verified vehicle", async () => {
    const result = await findTargetDriver(MOCK_PERSONAS.driver.phone);

    expect(result).toEqual({
      status: "ok",
      driver: expect.objectContaining({
        userId: MOCK_PERSONAS.driver.userId,
        name: "Duarte Persona",
        position: { lat: -8.8383, lng: 13.2344 },
        vehicleTypeCode: "moto",
        vehicleTypeName: "Motorizada",
      }),
    });
  });

  it("says so when the account is not a driver, and waits for a term", async () => {
    expect(await findTargetDriver(MOCK_PERSONAS.customer.phone)).toEqual({
      status: "not-found",
      message: "A pesquisa não encontrou nenhum motorista.",
    });
    expect(await findTargetDriver(undefined)).toEqual({ status: "idle" });
  });
});

describe("createSimulatedFreight", () => {
  it("confirms both addresses, quotes and orders, paid from the wallet", async () => {
    const result = await createSimulatedFreight(CUSTOMER, null, form(ORDER));

    expect(result.error).toBeUndefined();
    expect(result.data).toMatchObject({
      trackingCode: expect.stringMatching(/^TP-\d{8}-[A-F0-9]{6}$/),
      vehicleTypeName: "Motorizada",
      totalPriceCents: expect.any(Number),
    });
    expect(revalidatePath).toHaveBeenCalledWith("/simulators/customer");

    const trip = await getCustomerTrip(CUSTOMER, result.data!.trackingCode);
    expect(trip).toMatchObject({
      status: "ok",
      trip: {
        isOwnFreight: true,
        deliveryCode: null,
        rating: null,
        freight: {
          status: "searching_driver",
          recipientPhone: "+244923999888",
          payments: [{ status: "hold", amountCents: result.data!.totalPriceCents }],
        },
      },
    });
    const recent = await listPersonaFreights(CUSTOMER);
    expect(recent.status === "ok" && recent.freights[0]?.trackingCode).toBe(
      result.data!.trackingCode,
    );
  });

  it("shows the field errors without calling the backend", async () => {
    const result = await createSimulatedFreight(
      CUSTOMER,
      null,
      form({ ...ORDER, pickupReference: "ab", weightKg: 0, vehicleTypeCode: "" }),
    );

    expect(result.error).toMatchObject({
      pickupReference: ["O ponto de referência tem pelo menos 3 caracteres."],
      weightKg: ["O peso tem de ser maior que zero."],
      vehicleTypeCode: ["Falta o tipo de veículo do motorista alvo."],
    });
  });

  it("passes on a refusal of the backend, such as an empty wallet", async () => {
    server.use(
      http.post("*/api/v1/customer/freights", () =>
        problem(422, "WALLET_INSUFFICIENT_BALANCE", "Saldo insuficiente na carteira."),
      ),
    );

    const result = await createSimulatedFreight(CUSTOMER, null, form(ORDER));

    expect(result.error?.general).toEqual(["Saldo insuficiente na carteira."]);
  });

  it("refuses a driver persona as the customer", async () => {
    const result = await createSimulatedFreight(MOCK_PERSONAS.driver.userId, null, form(ORDER));

    expect(result.error?.general).toEqual(["Esta persona não é de cliente."]);
  });
});

describe("getCustomerTrip", () => {
  it("flags a freight of another customer and reads its delivery code", async () => {
    const trip = await getCustomerTrip(CUSTOMER, MOCK_FREIGHTS.inTransit.trackingCode);

    expect(trip).toMatchObject({
      status: "ok",
      trip: { isOwnFreight: false, deliveryCode: "482913" },
    });
  });

  it("answers not found for an unknown reference", async () => {
    expect(await getCustomerTrip(CUSTOMER, "TP-20990101-000000")).toEqual({ status: "not-found" });
  });
});

describe("customer trip actions", () => {
  it("refuses the receipt before the delivery", async () => {
    const order = await createSimulatedFreight(CUSTOMER, null, form(ORDER));

    const result = await confirmReceipt(CUSTOMER, order.data!.freightId);

    expect(result.error?.general).toEqual(["O frete ainda não foi entregue."]);
  });

  it("refuses the actions on a freight that is not the persona's", async () => {
    const chat = await sendCustomerChatMessage(
      CUSTOMER,
      MOCK_FREIGHTS.inTransit.id,
      null,
      form({ text: "Olá" }),
    );

    expect(chat.error?.general).toEqual(["Frete não encontrado."]);
    expect((await confirmReceipt(CUSTOMER, "../x")).error).toBeDefined();
  });
});
