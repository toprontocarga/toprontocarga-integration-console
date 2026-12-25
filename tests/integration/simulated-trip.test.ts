// @vitest-environment node
// One freight across the three features of the simulators (personas, cliente simulado, motorista
// simulado), through their Server Actions and queries against the stateful fake backend.
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confirmReceipt, rateDriver } from "@/features/customer-simulator/actions/customer-trip";
import { createSimulatedFreight } from "@/features/customer-simulator/actions/create-freight";
import { getCustomerTrip } from "@/features/customer-simulator/queries/get-customer-simulation";
import { createPersona } from "@/features/personas/actions/create-persona";
import type { Persona } from "@/features/personas/types";
import { offsetPoint } from "@/lib/geo";
import { logger } from "@/lib/logger";
import { MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import {
  rateCustomer,
  sendDriverChatMessage,
} from "@/features/driver-simulator/actions/driver-chat";
import { setDriverOnline } from "@/features/driver-simulator/actions/driver-status";
import {
  acceptOffer,
  capturePickupProof,
  deliverFreight,
  goToPickup,
  registerArrival,
  startTrip,
} from "@/features/driver-simulator/actions/trip-steps";
import {
  getDriverOffers,
  getDriverSimulation,
} from "@/features/driver-simulator/queries/get-driver-simulation";

const CUSTOMER = MOCK_PERSONAS.customer.userId;
const START = { lat: -8.8383, lng: 13.2344 };

function form(fields: Record<string, string | number>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
  return data;
}

async function newDriver(vehicleTypeCode: string): Promise<Persona> {
  const result = await createPersona(
    null,
    form({ kind: "DRIVER", vehicleTypeCode, lat: START.lat, lng: START.lng }),
  );
  if (!result.data) throw new Error(`Persona not created: ${JSON.stringify(result.error)}`);
  return result.data;
}

async function orderFreight(vehicleTypeCode: string) {
  const pickup = offsetPoint(START, 500, 45);
  const dropoff = offsetPoint(pickup, 3000, 135);
  const result = await createSimulatedFreight(
    CUSTOMER,
    null,
    form({
      pickupLat: pickup.lat,
      pickupLng: pickup.lng,
      pickupStreet: "Rua Rainha Ginga",
      pickupReference: "Em frente ao banco",
      dropoffLat: dropoff.lat,
      dropoffLng: dropoff.lng,
      dropoffStreet: "Avenida Revolução de Outubro",
      dropoffReference: "Junto à farmácia",
      description: "Caixas de teste",
      weightKg: 50,
      vehicleTypeCode,
      recipientName: "Carlos Dias",
      recipientPhone: "923999888",
    }),
  );
  if (!result.data) throw new Error(`Freight not created: ${JSON.stringify(result.error)}`);
  return result;
}

async function tripOf(persona: Persona) {
  const simulation = await getDriverSimulation(persona);
  if (!simulation.trip) throw new Error("The persona has no trip");
  return simulation.trip;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("a freight from order to rating, as both personas", () => {
  it("runs every step of a heavy freight, delivery code included", async () => {
    const driver = await newDriver("camiao");
    const order = await orderFreight("camiao");
    const { freightId, trackingCode } = order.data!;
    expect(order.message).toBe(
      `Frete ${trackingCode} criado: a oferta vai para os motoristas perto da recolha.`,
    );

    // Offline: no offers yet
    expect(await getDriverOffers(driver.userId)).toMatchObject({ status: "ok", offers: [] });
    const online = await setDriverOnline(driver.userId);
    expect(online.data).toMatchObject({ status: "AVAILABLE", inMatchingPool: true });
    const offers = await getDriverOffers(driver.userId);
    expect(offers.status === "ok" && offers.offers.map((offer) => offer.freightId)).toContain(
      freightId,
    );

    expect(await acceptOffer(driver.userId, freightId)).toEqual({
      data: null,
      message: `Frete ${trackingCode} aceite.`,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/simulators/driver");
    expect((await tripOf(driver)).freight.status).toBe("driver_assigned");

    await goToPickup(driver.userId, freightId, START);
    expect(await tripOf(driver)).toMatchObject({
      freight: { status: "en_route_to_pickup" },
      arrived: false,
    });

    expect((await registerArrival(driver.userId, freightId)).message).toBe(
      "Chegada ao local de recolha registada.",
    );
    expect(await tripOf(driver)).toMatchObject({
      freight: { status: "en_route_to_pickup" },
      arrived: true,
    });

    await capturePickupProof(driver.userId, freightId);
    expect((await tripOf(driver)).freight.status).toBe("picked_up");

    await startTrip(driver.userId, freightId);
    const onTheRoad = await tripOf(driver);
    expect(onTheRoad.freight.status).toBe("in_transit");
    expect(onTheRoad.deliveryCode).toMatch(/^\d{6}$/);

    const withoutCode = await deliverFreight(
      driver.userId,
      freightId,
      null,
      form({ recipientName: "Carlos Dias" }),
    );
    expect(withoutCode.error?.general).toEqual([
      "Este frete pede o código de entrega: copia-o da caixa de saída.",
    ]);
    const wrongCode = await deliverFreight(
      driver.userId,
      freightId,
      null,
      form({ recipientName: "Carlos Dias", deliveryCode: "000000" }),
    );
    expect(wrongCode.error?.general).toEqual(["O código de entrega não está correto."]);
    const delivered = await deliverFreight(
      driver.userId,
      freightId,
      null,
      form({ recipientName: "Carlos Dias", deliveryCode: onTheRoad.deliveryCode! }),
    );
    expect(delivered).toEqual({ data: null, message: "Entrega registada com sucesso." });

    const afterDelivery = await tripOf(driver);
    expect(afterDelivery.freight.status).toBe("delivered");
    expect(afterDelivery.rating).toEqual({ canRate: true, reason: null, rating: null });
    expect(
      afterDelivery.chat.status === "ok" && afterDelivery.chat.messages.map((m) => m.text),
    ).toEqual(
      expect.arrayContaining(["Transportador atribuído", "Viagem iniciada", "Carga entregue"]),
    );

    // The customer's side: chat, receipt and rating
    expect(
      (
        await sendDriverChatMessage(
          driver.userId,
          freightId,
          null,
          form({ text: "Entregue ao Carlos." }),
        )
      ).message,
    ).toBe("Mensagem enviada.");
    expect(await confirmReceipt(CUSTOMER, freightId)).toEqual({
      data: null,
      message: "Receção confirmada. O serviço está concluído.",
    });
    const customerTrip = await getCustomerTrip(CUSTOMER, trackingCode);
    expect(customerTrip).toMatchObject({
      status: "ok",
      trip: { isOwnFreight: true, freight: { status: "completed" }, rating: { canRate: true } },
    });

    expect(
      (await rateDriver(CUSTOMER, freightId, null, form({ stars: 5, comment: "Rápido." }))).message,
    ).toBe("Avaliação registada.");
    expect((await rateCustomer(driver.userId, freightId, null, form({ stars: 4 }))).message).toBe(
      "Avaliação registada.",
    );
    expect(
      (await rateCustomer(driver.userId, freightId, null, form({ stars: 4 }))).error?.general,
    ).toEqual(["Este frete já foi avaliado."]);
  });

  it("delivers a light freight without any code", async () => {
    const driver = await newDriver("carro");
    const { freightId } = (await orderFreight("carro")).data!;
    await setDriverOnline(driver.userId);

    await acceptOffer(driver.userId, freightId);
    await goToPickup(driver.userId, freightId, START);
    await registerArrival(driver.userId, freightId);
    await capturePickupProof(driver.userId, freightId);
    await startTrip(driver.userId, freightId);
    expect((await tripOf(driver)).deliveryCode).toBeNull();

    const delivered = await deliverFreight(
      driver.userId,
      freightId,
      null,
      form({ recipientName: "Carlos Dias" }),
    );

    expect(delivered.message).toBe("Entrega registada com sucesso.");
  });

  it("refuses a step out of order with the backend's message", async () => {
    const driver = await newDriver("carro");
    const { freightId } = (await orderFreight("carro")).data!;
    await setDriverOnline(driver.userId);
    await acceptOffer(driver.userId, freightId);

    const result = await startTrip(driver.userId, freightId);

    expect(result.error?.general?.[0]).toBe(
      'O frete está em "driver_assigned" e não permite este passo.',
    );
  });

  it("does not offer a freight to a driver with another vehicle type", async () => {
    const driver = await newDriver("moto");
    const { freightId } = (await orderFreight("camiao")).data!;
    await setDriverOnline(driver.userId);

    const offers = await getDriverOffers(driver.userId);

    expect(
      offers.status === "ok" && offers.offers.some((offer) => offer.freightId === freightId),
    ).toBe(false);
    expect((await acceptOffer(driver.userId, freightId)).error?.general).toEqual([
      "Este frete já não está disponível.",
    ]);
  });
});
