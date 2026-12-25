import { describe, expect, it } from "vitest";
import {
  channelTabHref,
  outboxHref,
  outboxQueryString,
  parseOutboxFilter,
  unseenMessageIds,
} from "@/features/outbox/utils";
import { buildOutboxMessage } from "@/tests/fixtures/outbox";

describe("parseOutboxFilter", () => {
  it("accepts no filter at all", () => {
    expect(parseOutboxFilter({})).toEqual({ success: true, filter: {} });
  });

  it("trims the recipient and treats blank as no recipient", () => {
    expect(parseOutboxFilter({ to: " 923000111 ", channel: "SMS" })).toEqual({
      success: true,
      filter: { to: "923000111", channel: "SMS" },
    });
    expect(parseOutboxFilter({ to: "   " })).toEqual({ success: true, filter: {} });
  });

  it("ignores an unknown channel", () => {
    expect(parseOutboxFilter({ channel: "WHATSAPP" })).toEqual({ success: true, filter: {} });
  });

  it("refuses a recipient shorter than the backend accepts, keeping what was typed", () => {
    expect(parseOutboxFilter({ to: " 92 ", channel: "EMAIL" })).toEqual({
      success: false,
      filter: { to: "92", channel: "EMAIL" },
      message: "Indica pelo menos 3 caracteres do telefone ou do email.",
    });
  });
});

describe("outbox links", () => {
  it("builds the query string without empty values", () => {
    expect(outboxQueryString({})).toBe("");
    expect(outboxQueryString({ to: "+244923", channel: "SMS" })).toBe("to=%2B244923&channel=SMS");
  });

  it("links to the page with or without a filter", () => {
    expect(outboxHref()).toBe("/outbox");
    expect(outboxHref({ to: "ana@teste.ao" })).toBe("/outbox?to=ana%40teste.ao");
  });

  it("keeps the recipient on the channel tabs", () => {
    expect(channelTabHref("923", "EMAIL")).toBe("/outbox?to=923&channel=EMAIL");
    expect(channelTabHref("923", "all")).toBe("/outbox?to=923");
    expect(channelTabHref(undefined, "all")).toBe("/outbox");
  });
});

describe("unseenMessageIds", () => {
  it("lists the messages not seen yet, newest first", () => {
    const messages = [
      buildOutboxMessage({ id: "c" }),
      buildOutboxMessage({ id: "b" }),
      buildOutboxMessage({ id: "a" }),
    ];

    expect(unseenMessageIds(messages, new Set(["a"]))).toEqual(["c", "b"]);
    expect(unseenMessageIds(messages, new Set(["a", "b", "c"]))).toEqual([]);
  });
});
