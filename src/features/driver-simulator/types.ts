import type { z } from "zod";
import type { FreightChatResult, FreightDetail } from "@/features/freights";
import type { Persona } from "@/features/personas";
import type { SupportConversationDetail } from "@/features/support";
import type {
  botSimulationSchema,
  customerRatingStatusSchema,
  driverFreightSchema,
  driverOfferSchema,
  driverStatusSchema,
} from "./schemas/driver-simulator.schema";

export type DriverStatus = z.infer<typeof driverStatusSchema>;
export type DriverOffer = z.infer<typeof driverOfferSchema>;
export type DriverFreight = z.infer<typeof driverFreightSchema>;
export type CustomerRatingStatus = z.infer<typeof customerRatingStatusSchema>;
export type BotSimulation = z.infer<typeof botSimulationSchema>;

export type TripStepId = "go-to-pickup" | "arrival" | "pickup-proof" | "start-trip" | "delivery";
export type TripStepState = "done" | "current" | "pending";

export interface TripStep {
  id: TripStepId;
  label: string;
  state: TripStepState;
}

/** The persona's latest trip, as the driver sees it and as the admin sees it. */
export interface DriverTrip {
  freight: FreightDetail;
  /** "Registar a chegada" already done (from `GET driver/freights/:id`). */
  arrived: boolean;
  /** Code of the SMS the recipient got at the start of the trip, from the outbox. */
  deliveryCode: string | null;
  chat: FreightChatResult;
  rating: CustomerRatingStatus | null;
}

export interface DriverSimulation {
  persona: Persona;
  status: { status: "ok"; driver: DriverStatus } | { status: "error"; message: string };
  trip: DriverTrip | null;
  /** Failure while looking for the latest trip; the rest of the page still works. */
  tripError?: string;
  support: DriverSupportResult;
}

/** The persona's latest support conversation (UC-MOT-34), `null` before the first one. */
export type DriverSupportResult =
  | { status: "ok"; conversation: SupportConversationDetail | null }
  | { status: "error"; message: string };

export type OffersResult =
  { status: "ok"; offers: DriverOffer[]; fetchedAt: string } | { status: "error"; message: string };

export type BotListResult =
  { status: "ok"; simulations: BotSimulation[] } | { status: "error"; message: string };
