// @vitest-environment node
import { http } from "msw";
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listPersonas } from "@/features/personas";
import { logger } from "@/lib/logger";
import { buildPersona } from "@/tests/fixtures/persona";
import { problem } from "@/tests/mocks/envelope";
import { MOCK_FREIGHTS, MOCK_PERSONAS } from "@/tests/mocks/mock-ids";
import { server } from "@/tests/mocks/node";
import { startBot, stopBot } from "../actions/bot";
import { setDriverOffline, setDriverOnline, setDriverPosition } from "../actions/driver-status";
import { acceptOffer, goToPickup } from "../actions/trip-steps";
import {
  getDriverOffers,
  getDriverSimulation,
  listBotSimulations,
} from "../queries/get-driver-simulation";
import { sendDriverLocation } from "../queries/send-driver-location";

const DRIVER = MOCK_PERSONAS.driver.userId;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
});

describe("getDriverSimulation", () => {
  it("reads the status of a persona with no trip", async () => {
    const simulation = await getDriverSimulation(buildPersona());

    expect(simulation.status).toMatchObject({
      status: "ok",
      driver: {
        status: "OFFLINE",
        inMatchingPool: false,
        eligibility: { isAccountApproved: true, hasVerifiedVehicle: true },
      },
    });
    expect(simulation.trip).toBeNull();
  });

  it("keeps the page up when the driver API fails", async () => {
    server.use(
      http.get("*/api/v1/driver/status", () =>
        problem(503, "SERVICE_UNAVAILABLE", "API em manutenção."),
      ),
    );

    const simulation = await getDriverSimulation(buildPersona());

    expect(simulation.status).toEqual({ status: "error", message: "API em manutenção." });
  });
});

describe("driver status and position", () => {
  it("goes online and offline", async () => {
    expect((await setDriverOnline(DRIVER)).data?.status).toBe("AVAILABLE");
    const offline = await setDriverOffline(DRIVER);

    expect(offline.data?.status).toBe("OFFLINE");
    expect(revalidatePath).toHaveBeenCalledWith("/simulators/driver");
  });

  it("moves the persona, which the personas list then shows", async () => {
    const result = await setDriverPosition(DRIVER, null, form({ lat: "-8.9157", lng: "13.1868" }));

    expect(result).toEqual({ data: null, message: "Posição do motorista atualizada." });
    const list = await listPersonas("DRIVER");
    expect(list.status === "ok" && list.personas[0]?.driver?.position).toEqual({
      lat: -8.9157,
      lng: 13.1868,
    });
  });

  it("checks the coordinates and the ids before any call", async () => {
    expect(
      (await setDriverPosition(DRIVER, null, form({ lat: "95", lng: "13" }))).error?.lat,
    ).toEqual(["Latitude inválida."]);
    expect((await setDriverOnline("../admin")).error).toBeDefined();
    expect((await acceptOffer(DRIVER, "x/../y")).error).toBeDefined();
    expect(
      (await goToPickup(DRIVER, MOCK_FREIGHTS.searching.id, { lat: Number.NaN, lng: 1 })).error,
    ).toBeDefined();
  });

  it("sends one GPS point and reports a refusal as the caller's", async () => {
    const sent = await sendDriverLocation(DRIVER, { lat: -8.84, lng: 13.24 });
    expect(sent).toMatchObject({ status: "ok", position: { lat: -8.84, lng: 13.24 } });

    server.use(
      http.patch("*/api/v1/driver/location", () =>
        problem(400, "VALIDATION_ERROR", "Coordenadas inválidas."),
      ),
    );
    expect(await sendDriverLocation(DRIVER, { lat: -8.84, lng: 13.24 })).toEqual({
      status: "error",
      message: "Coordenadas inválidas.",
      httpStatus: 422,
    });
  });
});

describe("getDriverOffers", () => {
  it("reports an account that is not a persona", async () => {
    expect(await getDriverOffers("0f1e2d3c-0000-4000-8000-0000000000ff")).toEqual({
      status: "error",
      message: "Esta conta não é uma persona de teste da consola.",
    });
  });
});

describe("driver bot", () => {
  it("starts, lists and stops the bot", async () => {
    const started = await startBot(DRIVER, null, form({ legSeconds: "30" }));

    expect(started.message).toBe("Bot à espera da primeira oferta.");
    expect(started.data).toMatchObject({
      status: "RUNNING",
      phase: "WAITING_OFFER",
      settings: { legSeconds: 30 },
    });
    const list = await listBotSimulations();
    expect(list.status === "ok" && list.simulations.map((item) => item.id)).toEqual([
      started.data!.id,
    ]);

    const again = await startBot(DRIVER, null, form({}));
    expect(again.error?.general).toEqual(["Já há um bot a conduzir esta persona."]);

    const stopped = await stopBot(started.data!.id);
    expect(stopped).toMatchObject({
      data: { status: "STOPPED" },
      message: "Bot motorista parado.",
    });
  });

  it("drives to a given freight", async () => {
    server.use(
      http.post("*/api/v1/admin/dev/simulations/driver", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        expect(body).toEqual({
          driverUserId: DRIVER,
          freightRef: "TP-20261224-EF34GH",
          pauseSeconds: 0,
        });
        return problem(
          422,
          "DEV_DRIVER_SIMULATION_VEHICLE_MISMATCH",
          "O veículo da persona não serve para este frete.",
        );
      }),
    );

    const result = await startBot(
      DRIVER,
      null,
      form({ freightRef: "TP-20261224-EF34GH", pauseSeconds: "0" }),
    );

    expect(result.error?.general).toEqual(["O veículo da persona não serve para este frete."]);
  });

  it("refuses a customer persona and times out of range", async () => {
    expect((await startBot(MOCK_PERSONAS.customer.userId, null, form({}))).error?.general).toEqual([
      "O bot só conduz personas de motorista criadas pela consola.",
    ]);
    expect((await startBot(DRIVER, null, form({ legSeconds: "5" }))).error?.legSeconds).toEqual([
      "Cada trajeto dura pelo menos 20 s.",
    ]);
  });
});
