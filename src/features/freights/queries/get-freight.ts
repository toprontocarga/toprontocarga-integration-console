import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { freightChatSchema, freightDetailSchema } from "../schemas/freight.schema";
import type { FreightChatResult, FreightLookupResult } from "../types";
import { parseFreightRef } from "../utils";

/**
 * One freight by tracking code or id, through `GET admin/dev/freights/:freightRef` (dev tools):
 * addresses, parties, status history, payments and the state of the delivery code.
 */
export async function getFreight(reference: string): Promise<FreightLookupResult> {
  const freightRef = parseFreightRef(reference);
  if (!freightRef) return { status: "not-found" };

  try {
    const { data } = await adminRequest({
      path: `admin/dev/freights/${encodeURIComponent(freightRef)}`,
      schema: freightDetailSchema,
    });
    return { status: "ok", freight: data };
  } catch (error) {
    if (isApiError(error) && error.code === "DEV_FREIGHT_NOT_FOUND") return { status: "not-found" };
    return { status: "error", message: getErrorMessage(error) };
  }
}

/**
 * Chat of a freight as support sees it (`GET admin/freights/:freightId/chat`, read only): the
 * messages of customer and driver mixed with the status changes, oldest first.
 */
export async function getFreightChat(freightId: string): Promise<FreightChatResult> {
  try {
    const { data } = await adminRequest({
      path: `admin/freights/${encodeURIComponent(freightId)}/chat`,
      schema: freightChatSchema,
    });
    return { status: "ok", messages: data.messages };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}
