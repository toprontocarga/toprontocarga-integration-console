import type { z } from "zod";
import type { FreightChatResult, FreightDetail, FreightSummary } from "@/features/freights";
import type { GeoPoint } from "@/lib/geo";
import type {
  driverRatingStatusSchema,
  freightOrderFormSchema,
  quoteSchema,
} from "./schemas/customer-simulator.schema";

export type Quote = z.infer<typeof quoteSchema>;
export type FreightOrderInput = z.infer<typeof freightOrderFormSchema>;
export type DriverRatingStatus = z.infer<typeof driverRatingStatusSchema>;

/** The driver the freight is made for: where it is and what it drives. */
export interface TargetDriver {
  userId: string;
  name: string;
  phone: string | null;
  status: string;
  position: GeoPoint | null;
  vehicleTypeCode: string | null;
  vehicleTypeName: string | null;
  capacityKg: number | null;
}

export type TargetDriverResult =
  | { status: "idle" }
  | { status: "ok"; driver: TargetDriver }
  | { status: "not-found"; message: string }
  | { status: "error"; message: string };

/** What "Cotar e criar frete" returns to the form. */
export interface CreatedOrder {
  freightId: string;
  trackingCode: string;
  totalPriceCents: number;
  vehicleTypeName: string;
}

export interface CustomerTrip {
  freight: FreightDetail;
  /** The freight is not this persona's (a reference typed by hand). */
  isOwnFreight: boolean;
  deliveryCode: string | null;
  chat: FreightChatResult;
  rating: DriverRatingStatus | null;
}

export type CustomerTripResult =
  | { status: "ok"; trip: CustomerTrip }
  | { status: "not-found" }
  | { status: "error"; message: string };

export type RecentFreightsResult =
  { status: "ok"; freights: FreightSummary[] } | { status: "error"; message: string };
