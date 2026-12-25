"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  optionalText,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { personaRequest } from "@/lib/api/persona-client";
import { resourceIdSchema } from "@/lib/validations/resource-id";
import {
  confirmedAddressSchema,
  createdFreightSchema,
  freightOrderFormSchema,
  quoteSchema,
} from "../schemas/customer-simulator.schema";
import type { CreatedOrder } from "../types";

const FIELDS = [
  "pickupLat",
  "pickupLng",
  "pickupStreet",
  "pickupReference",
  "dropoffLat",
  "dropoffLng",
  "dropoffStreet",
  "dropoffReference",
  "description",
  "weightKg",
  "vehicleTypeCode",
  "recipientName",
  "recipientPhone",
] as const;

/**
 * Creates a freight as the customer persona, the way the app does: confirm both addresses
 * (`customer/addresses/confirm`), quote (`customer/pricing/calculate`) and order
 * (`customer/freights`, paid from the wallet). The offer then reaches drivers near the pickup.
 */
export async function createSimulatedFreight(
  personaId: string,
  _previous: ActionState<CreatedOrder>,
  formData: FormData,
): Promise<ActionResult<CreatedOrder>> {
  const persona = resourceIdSchema.safeParse(personaId);
  if (!persona.success) return validationFailure(persona.error);
  const form = freightOrderFormSchema.safeParse(
    Object.fromEntries(FIELDS.map((field) => [field, optionalText(formData, field) ?? ""])),
  );
  if (!form.success) return validationFailure(form.error);
  const order = form.data;
  const asCustomer = { personaId: persona.data, as: "customer" as const, method: "POST" as const };

  try {
    const confirmAddress = async (address: {
      lat: number;
      lng: number;
      street: string;
      referencePoint: string;
    }) => {
      const { data } = await personaRequest({
        ...asCustomer,
        path: "customer/addresses/confirm",
        body: address,
        schema: confirmedAddressSchema,
      });
      return data.id;
    };
    const [pickupAddressId, dropoffAddressId] = await Promise.all([
      confirmAddress({
        lat: order.pickupLat,
        lng: order.pickupLng,
        street: order.pickupStreet,
        referencePoint: order.pickupReference,
      }),
      confirmAddress({
        lat: order.dropoffLat,
        lng: order.dropoffLng,
        street: order.dropoffStreet,
        referencePoint: order.dropoffReference,
      }),
    ]);
    const { data: quote } = await personaRequest({
      ...asCustomer,
      path: "customer/pricing/calculate",
      body: {
        pickup: { lat: order.pickupLat, lng: order.pickupLng, address: order.pickupStreet },
        dropoff: { lat: order.dropoffLat, lng: order.dropoffLng, address: order.dropoffStreet },
        cargo: { description: order.description, weightKg: order.weightKg },
        vehicleTypeCode: order.vehicleTypeCode,
      },
      schema: quoteSchema,
    });
    const { data: freight } = await personaRequest({
      ...asCustomer,
      path: "customer/freights",
      body: {
        quoteId: quote.id,
        pickupAddressId,
        dropoffAddressId,
        recipientName: order.recipientName,
        recipientPhone: order.recipientPhone,
      },
      schema: createdFreightSchema,
    });
    revalidatePath(ROUTES.customerSimulator);
    return {
      data: {
        freightId: freight.id,
        trackingCode: freight.trackingCode,
        totalPriceCents: quote.totalPriceCents,
        vehicleTypeName: quote.vehicleTypeName,
      },
      message: `Frete ${freight.trackingCode} criado: a oferta vai para os motoristas perto da recolha.`,
    };
  } catch (error) {
    return actionFailure(error, { action: "createSimulatedFreight", personaId: persona.data });
  }
}
