import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/** MSW in Node: intercepts the server's `fetch` calls to the backend. */
export const server = setupServer(...handlers);

/** For the Next.js server (src/instrumentation.ts): calls with no handler go out untouched. */
export function startMockBackend(): void {
  server.listen({ onUnhandledRequest: "bypass" });
}
