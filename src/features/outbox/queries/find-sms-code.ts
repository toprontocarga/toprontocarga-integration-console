import "server-only";
import { latestSmsCode } from "../utils";
import { getOutboxMessages } from "./get-outbox-messages";

/**
 * The code of the newest SMS to `phone` sent since `since`, or null (also when the outbox does not
 * answer: the simulator then asks for the code by hand).
 */
export async function findSmsCode(phone: string, since?: string): Promise<string | null> {
  const result = await getOutboxMessages({ to: phone, channel: "SMS" });
  return result.status === "ok" ? latestSmsCode(result.messages, since) : null;
}
