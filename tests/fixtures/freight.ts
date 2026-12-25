import type { FreightChatMessage, FreightDetail } from "@/features/freights/types";
import { freightChatSchema, freightDetailSchema } from "@/features/freights/schemas/freight.schema";
import { mockChatPayload, mockFreightPayload } from "@/tests/mocks/dev-tools-backend";
import { MOCK_FREIGHTS } from "@/tests/mocks/mock-ids";

/**
 * The fake freight in transit (driver Bruno, open incident, hold payment, active delivery code),
 * parsed by the console's schema like the real response. Raw fields (decimal kwanzas) override.
 */
export function buildFreightDetail(overrides: Record<string, unknown> = {}): FreightDetail {
  return freightDetailSchema.parse({
    ...mockFreightPayload(MOCK_FREIGHTS.inTransit.id),
    ...overrides,
  });
}

/** The fake chat of the freight in transit: a status change, a customer text, a driver location. */
export function buildFreightChat(): FreightChatMessage[] {
  return freightChatSchema.parse({
    freightId: MOCK_FREIGHTS.inTransit.id,
    writable: false,
    quickReplies: [],
    messages: mockChatPayload(MOCK_FREIGHTS.inTransit.id),
  }).messages;
}
