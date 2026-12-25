import "server-only";
import { getFreight, getFreightChat, listFreights } from "@/features/freights";
import { findSmsCode } from "@/features/outbox";
import type { Persona } from "@/features/personas";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { personaRequest } from "@/lib/api/persona-client";
import { logger } from "@/lib/logger";
import { BOT_LIST_LIMIT } from "../constants";
import {
  botSimulationListSchema,
  customerRatingStatusSchema,
  driverFreightSchema,
  driverOfferListSchema,
  driverStatusSchema,
} from "../schemas/driver-simulator.schema";
import type { BotListResult, DriverSimulation, DriverTrip, OffersResult } from "../types";
import { isDelivered, tripStartedAt } from "../utils";
import { getDriverSupport } from "./get-driver-support";

/** `GET driver/status` as the persona: online or not and why it cannot enter matching. */
async function getDriverStatus(personaId: string): Promise<DriverSimulation["status"]> {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: "driver/status",
      schema: driverStatusSchema,
    });
    return { status: "ok", driver: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** Whether "Registar a chegada" is done: only the driver's own view of the freight says it. */
async function hasArrived(personaId: string, freightId: string): Promise<boolean> {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}`,
      schema: driverFreightSchema,
    });
    return Boolean(data.pickupArrivedAt);
  } catch (error) {
    logger.warn("Driver view of the freight unavailable", {
      freightId,
      message: getErrorMessage(error),
    });
    return false;
  }
}

async function getRatingStatus(personaId: string, freightId: string) {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: `driver/freights/${encodeURIComponent(freightId)}/rating`,
      schema: customerRatingStatusSchema,
    });
    return data;
  } catch (error) {
    logger.warn("Customer rating status unavailable", {
      freightId,
      message: getErrorMessage(error),
    });
    return null;
  }
}

/** The persona's latest trip (in service or just delivered), with what each step needs. */
async function getLatestTrip(
  personaId: string,
): Promise<{ trip: DriverTrip | null; error?: string }> {
  const list = await listFreights({ userId: personaId });
  if (list.status !== "ok") return { trip: null, error: list.message };
  const latest = list.freights.find(
    (freight) => freight.driver?.userId === personaId && freight.status !== "cancelled",
  );
  if (!latest) return { trip: null };

  const detail = await getFreight(latest.id);
  if (detail.status === "error") return { trip: null, error: detail.message };
  if (detail.status === "not-found") return { trip: null };
  const { freight } = detail;

  const needsCode = freight.deliveryCode !== null && !isDelivered(freight.status);
  const [arrived, deliveryCode, chat, rating] = await Promise.all([
    freight.status === "en_route_to_pickup"
      ? hasArrived(personaId, freight.id)
      : Promise.resolve(false),
    needsCode
      ? findSmsCode(freight.recipientPhone, tripStartedAt(freight.statusHistory))
      : Promise.resolve(null),
    getFreightChat(freight.id),
    isDelivered(freight.status) ? getRatingStatus(personaId, freight.id) : Promise.resolve(null),
  ]);
  return { trip: { freight, arrived, deliveryCode, chat, rating } };
}

/** Everything the driver simulator shows for one persona, read on the server. */
export async function getDriverSimulation(persona: Persona): Promise<DriverSimulation> {
  const [status, latest, support] = await Promise.all([
    getDriverStatus(persona.userId),
    getLatestTrip(persona.userId),
    getDriverSupport(persona.userId),
  ]);
  return {
    persona,
    status,
    trip: latest.trip,
    ...(latest.error && { tripError: latest.error }),
    support,
  };
}

/** Offers near the persona (`GET driver/freights/offers`), for the page's polling. */
export async function getDriverOffers(personaId: string): Promise<OffersResult> {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "driver",
      path: "driver/freights/offers",
      schema: driverOfferListSchema,
    });
    return { status: "ok", offers: data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

/** Latest trips of the backend's driver bot (`GET admin/dev/simulations/driver`). */
export async function listBotSimulations(): Promise<BotListResult> {
  try {
    const { data } = await adminRequest({
      path: `admin/dev/simulations/driver?limit=${BOT_LIST_LIMIT}`,
      schema: botSimulationListSchema,
    });
    return { status: "ok", simulations: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}
