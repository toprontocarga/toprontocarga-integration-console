import { describe, expect, it } from "vitest";
import { buildSupportConversation } from "@/tests/fixtures/support";
import { supportReplyFormSchema } from "../schemas/support.schema";
import {
  parseSupportFilter,
  supportConversationHref,
  supportMessageSide,
  supportQueueHref,
  supportStatusVariant,
} from "../utils";

describe("support utils", () => {
  it("builds the queue and conversation links", () => {
    expect(supportQueueHref()).toBe("/support");
    expect(supportQueueHref({ status: "CLOSED" })).toBe("/support?status=CLOSED");
    expect(supportConversationHref("a b")).toBe("/support/a%20b");
  });

  it("reads the filter and refuses an unknown state", () => {
    expect(parseSupportFilter({ status: "" })).toEqual({ success: true, filter: {} });
    expect(parseSupportFilter({ status: "OPEN" })).toEqual({
      success: true,
      filter: { status: "OPEN" },
    });
    expect(parseSupportFilter({ status: "open" })).toMatchObject({ success: false });
  });

  it("places support on the right and colours the states", () => {
    const [driverMessage] = buildSupportConversation().messages;
    expect(supportMessageSide(driverMessage!)).toBe("requester");
    expect(supportMessageSide({ ...driverMessage!, senderRole: "ADMIN" })).toBe("support");
    expect(supportStatusVariant("OPEN")).toBe("warning");
    expect(supportStatusVariant("SOMETHING_NEW")).toBe("default");
  });

  it("needs text unless the reply closes the conversation", () => {
    expect(supportReplyFormSchema.safeParse({ closeConversation: true }).success).toBe(true);
    expect(
      supportReplyFormSchema.safeParse({ message: "Olá", closeConversation: false }).success,
    ).toBe(true);
    expect(
      supportReplyFormSchema.safeParse({ message: "x".repeat(2001), closeConversation: true })
        .success,
    ).toBe(false);
  });
});
