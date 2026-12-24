/**
 * Server start in the Node.js runtime (called by src/instrumentation.ts).
 * - Validates the env now: a production API URL or a missing secret stops the process here.
 *   Next.js alone would keep running and answer 500; exiting lets Docker and the deploy see it.
 * - With API_MOCKING=enabled, answers the backend calls with the MSW handlers (local work and E2E
 *   without a backend).
 */
export async function registerNode(): Promise<void> {
  const { env } = await import("@/lib/env").catch(() => {
    // createEnv has already printed which variables are wrong
    process.exit(1);
  });

  if (env.API_MOCKING === "enabled") {
    const { startMockBackend } = await import("@/tests/mocks/node");
    startMockBackend();
  }
}
