/**
 * Runs once when the server starts, before it accepts requests. The work lives in
 * `instrumentation-node.ts` because this file is also compiled for the Edge Runtime, which has
 * no `process.exit`.
 *
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNode } = await import("./instrumentation-node");
    await registerNode();
  }
}
