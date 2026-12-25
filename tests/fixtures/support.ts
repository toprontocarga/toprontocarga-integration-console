import { disputeSchema } from "@/features/disputes/schemas/dispute.schema";
import type { Dispute } from "@/features/disputes/types";
import { incidentSchema } from "@/features/incidents/schemas/incident.schema";
import type { Incident } from "@/features/incidents/types";
import { supportConversationDetailSchema } from "@/features/support/schemas/support.schema";
import type { SupportConversationDetail } from "@/features/support/types";
import {
  mockDisputePayload,
  mockIncidentPayload,
  mockSupportConversationPayload,
} from "@/tests/mocks/support-backend";
import { MOCK_SUPPORT } from "@/tests/mocks/mock-ids";

/**
 * The fake's open, high priority conversation (driver Bruno, a freight on the road, a text and a
 * location), parsed by the console's schema. Raw fields override.
 */
export function buildSupportConversation(
  overrides: Record<string, unknown> = {},
): SupportConversationDetail {
  return supportConversationDetailSchema.parse({
    ...mockSupportConversationPayload(MOCK_SUPPORT.openConversation.id),
    ...overrides,
  });
}

/** The fake's open, high priority ticket (damaged goods, one photo, refund possible). */
export function buildDispute(overrides: Record<string, unknown> = {}): Dispute {
  return disputeSchema.parse({ ...mockDisputePayload(MOCK_SUPPORT.openDispute.id), ...overrides });
}

/** The fake's open emergency (an accident, one photo). */
export function buildIncident(overrides: Record<string, unknown> = {}): Incident {
  return incidentSchema.parse({
    ...mockIncidentPayload(MOCK_SUPPORT.emergencyIncident.id),
    ...overrides,
  });
}
