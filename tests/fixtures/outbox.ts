import type { OutboxMessage } from "@/features/outbox";

/** An SMS with a verification code, as the outbox returns it. */
export function buildOutboxMessage(overrides: Partial<OutboxMessage> = {}): OutboxMessage {
  return {
    id: "message-1",
    channel: "SMS",
    to: "+244923000111",
    subject: null,
    content: "ToPronto: o seu código de verificação é 123456.",
    code: "123456",
    createdAt: "2026-12-24T09:30:00.000Z",
    ...overrides,
  };
}
