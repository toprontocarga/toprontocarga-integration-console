import { setupServer } from "msw/node";
import { setSupportSourceFactory } from "@/features/support/realtime/support-hub";
import { handlers } from "./handlers";
import { createMockSupportSource } from "./support-backend";

/** MSW in Node: intercepts the server's `fetch` calls to the backend. */
export const server = setupServer(...handlers);

/**
 * For the Next.js server (src/instrumentation.ts): calls with no handler go out untouched, and the
 * support page's live feed comes from the fake backend instead of the admin API's WebSocket.
 */
export function startMockBackend(): void {
  server.listen({ onUnhandledRequest: "bypass" });
  setSupportSourceFactory(createMockSupportSource);
}
