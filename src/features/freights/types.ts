import type { z } from "zod";
import type {
  freightChatSchema,
  freightDetailSchema,
  freightSummarySchema,
} from "./schemas/freight.schema";

export type FreightSummary = z.infer<typeof freightSummarySchema>;
export type FreightDetail = z.infer<typeof freightDetailSchema>;
export type FreightStatusEntry = FreightDetail["statusHistory"][number];
export type FreightPayment = FreightDetail["payments"][number];
export type FreightChat = z.infer<typeof freightChatSchema>;
export type FreightChatMessage = FreightChat["messages"][number];

/** Filter of the freights page (`?status=&userId=`). */
export interface FreightFilter {
  status?: string;
  userId?: string;
}

export type FreightListResult =
  | { status: "ok"; freights: FreightSummary[] }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export type FreightLookupResult =
  | { status: "ok"; freight: FreightDetail }
  | { status: "not-found" }
  | { status: "error"; message: string };

export type FreightChatResult =
  { status: "ok"; messages: FreightChatMessage[] } | { status: "error"; message: string };
