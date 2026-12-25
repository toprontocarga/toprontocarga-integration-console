import "server-only";
import { getFreight, getFreightChat, listFreights } from "@/features/freights";
import { findSmsCode } from "@/features/outbox";
import { findUsers } from "@/features/users";
import { getErrorMessage } from "@/lib/api/errors";
import { personaRequest } from "@/lib/api/persona-client";
import { logger } from "@/lib/logger";
import { RECENT_FREIGHTS_SHOWN } from "../constants";
import { driverRatingStatusSchema } from "../schemas/customer-simulator.schema";
import type { CustomerTripResult, RecentFreightsResult, TargetDriverResult } from "../types";
import { toTargetDriver } from "../utils";

const DELIVERED = ["delivered", "completed"];

/** The driver the freight is made for, found by phone, email or id (`GET admin/dev/users`). */
export async function findTargetDriver(term: string | undefined): Promise<TargetDriverResult> {
  const search = await findUsers(term);
  switch (search.status) {
    case "idle":
      return { status: "idle" };
    case "invalid":
    case "error":
      return { status: search.status === "error" ? "error" : "not-found", message: search.message };
    case "ok": {
      const driver = toTargetDriver(search.users);
      return driver
        ? { status: "ok", driver }
        : { status: "not-found", message: "A pesquisa não encontrou nenhum motorista." };
    }
  }
}

async function getRatingStatus(personaId: string, freightId: string) {
  try {
    const { data } = await personaRequest({
      personaId,
      as: "customer",
      path: `customer/freights/${encodeURIComponent(freightId)}/rating`,
      schema: driverRatingStatusSchema,
    });
    return data;
  } catch (error) {
    logger.warn("Driver rating status unavailable", { freightId, message: getErrorMessage(error) });
    return null;
  }
}

/** The freight the persona follows: status, delivery code from the outbox, chat and rating. */
export async function getCustomerTrip(
  personaId: string,
  reference: string,
): Promise<CustomerTripResult> {
  const detail = await getFreight(reference);
  if (detail.status !== "ok") return detail;
  const { freight } = detail;
  const delivered = DELIVERED.includes(freight.status);
  const startedAt = freight.statusHistory.find((entry) => entry.status === "in_transit")?.createdAt;

  const [deliveryCode, chat, rating] = await Promise.all([
    freight.deliveryCode && startedAt
      ? findSmsCode(freight.recipientPhone, startedAt)
      : Promise.resolve(null),
    getFreightChat(freight.id),
    delivered ? getRatingStatus(personaId, freight.id) : Promise.resolve(null),
  ]);
  return {
    status: "ok",
    trip: {
      freight,
      isOwnFreight: freight.sender.userId === personaId,
      deliveryCode,
      chat,
      rating,
    },
  };
}

/** The persona's latest freights as sender, to follow one again. */
export async function listPersonaFreights(personaId: string): Promise<RecentFreightsResult> {
  const result = await listFreights({ userId: personaId });
  if (result.status !== "ok") return { status: "error", message: result.message };
  return {
    status: "ok",
    freights: result.freights
      .filter((freight) => freight.sender.userId === personaId)
      .slice(0, RECENT_FREIGHTS_SHOWN),
  };
}
