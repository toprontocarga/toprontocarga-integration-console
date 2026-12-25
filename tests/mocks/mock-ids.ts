/** Ids shared by the fake backends (tests/mocks) and the tests that read them. */
export const MOCK_IDS = {
  customer: "0f1e2d3c-0000-4000-8000-000000000001",
  driver: "0f1e2d3c-0000-4000-8000-000000000002",
  duplicateDriver: "0f1e2d3c-0000-4000-8000-000000000003",
  vehicle: "0f1e2d3c-0000-4000-8000-000000000010",
  company: "0f1e2d3c-0000-4000-8000-000000000020",
  pendingWithdrawal: "0f1e2d3c-0000-4000-8000-000000000030",
  processingWithdrawal: "0f1e2d3c-0000-4000-8000-000000000031",
} as const;

/** Freights of the fake dev tools backend: one on the road, one still looking for a driver. */
export const MOCK_FREIGHTS = {
  inTransit: { id: "0f1e2d3c-0000-4000-8000-000000000040", trackingCode: "TP-20261224-AB12CD" },
  searching: { id: "0f1e2d3c-0000-4000-8000-000000000041", trackingCode: "TP-20261224-EF34GH" },
} as const;

/** Recipient of the freight on the road: the delivery code goes to this phone. */
export const MOCK_RECIPIENT_PHONE = "+244923000444";

/**
 * Test personas the fake dev tools start with: a customer with a funded wallet and a driver on a
 * motorbike in Luanda, both ready to use in the simulators.
 */
export const MOCK_PERSONAS = {
  customer: { userId: "0f1e2d3c-0000-4000-8000-000000000050", phone: "+244900000150" },
  driver: { userId: "0f1e2d3c-0000-4000-8000-000000000051", phone: "+244900000151" },
} as const;
