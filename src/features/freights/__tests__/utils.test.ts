import { describe, expect, it } from "vitest";
import {
  addressText,
  chatMessageText,
  chatSenderText,
  chatSide,
  freightHref,
  freightsHref,
  freightStatusLabel,
  freightStatusVariant,
  parseFreightFilter,
  parseFreightRef,
} from "@/features/freights/utils";
import { buildFreightChat } from "@/tests/fixtures/freight";

const FREIGHT_ID = "00000000-0000-4000-8000-000000000040";

describe("parseFreightRef", () => {
  it("takes a tracking code in any case, uppercased as the backend stores it", () => {
    expect(parseFreightRef(" tp-20261224-ab12cd ")).toBe("TP-20261224-AB12CD");
    expect(parseFreightRef("TRC-2026-AB12")).toBe("TRC-2026-AB12");
  });

  it("takes an id, lowercased", () => {
    expect(parseFreightRef(FREIGHT_ID.toUpperCase())).toBe(FREIGHT_ID);
  });

  it("refuses anything else", () => {
    expect(parseFreightRef(undefined)).toBeNull();
    expect(parseFreightRef("")).toBeNull();
    expect(parseFreightRef("TP-2026")).toBeNull();
    expect(parseFreightRef("../admin")).toBeNull();
  });
});

describe("parseFreightFilter", () => {
  it("keeps a known status and a valid account id, both lowercased", () => {
    expect(parseFreightFilter({ status: "IN_TRANSIT", userId: FREIGHT_ID.toUpperCase() })).toEqual({
      success: true,
      filter: { status: "in_transit", userId: FREIGHT_ID },
    });
  });

  it("ignores an unknown status and an empty account id", () => {
    expect(parseFreightFilter({ status: "lost", userId: " " })).toEqual({
      success: true,
      filter: { status: undefined, userId: undefined },
    });
  });

  it("refuses an account id that is not a UUID", () => {
    expect(parseFreightFilter({ status: "delivered", userId: "bruno" })).toEqual({
      success: false,
      filter: { status: "delivered" },
      message: "O ID da conta tem de ser um UUID.",
    });
  });
});

describe("links", () => {
  it("builds the list and detail links", () => {
    expect(freightsHref()).toBe("/freights");
    expect(freightsHref({ status: "in_transit", userId: FREIGHT_ID })).toBe(
      `/freights?status=in_transit&userId=${FREIGHT_ID}`,
    );
    expect(freightHref("TP-20261224-AB12CD")).toBe("/freights/TP-20261224-AB12CD");
  });
});

describe("status texts", () => {
  it("uses the backend's labels and shows an unknown status as it came", () => {
    expect(freightStatusLabel("in_transit")).toBe("Em transporte");
    expect(freightStatusVariant("in_transit")).toBe("info");
    expect(freightStatusLabel("teleported")).toBe("teleported");
    expect(freightStatusVariant("teleported")).toBe("default");
  });
});

describe("chat texts", () => {
  const [system, customer, driver] = buildFreightChat();

  it("places status changes in the middle and the driver on the right", () => {
    expect(chatSide(system!)).toBe("system");
    expect(chatSide(customer!)).toBe("customer");
    expect(chatSide(driver!)).toBe("driver");
  });

  it("names the sender with the role, but not on status changes", () => {
    expect(chatSenderText(system!)).toBeNull();
    expect(chatSenderText(customer!)).toBe("Cliente · Ana Lopes");
    expect(chatSenderText(driver!)).toBe("Motorista · Bruno Mendes");
  });

  it("describes a shared location or photo that has no text", () => {
    expect(chatMessageText(customer!)).toBe("A carga está no portão.");
    expect(chatMessageText(driver!)).toBe("Localização: -8.81470, 13.23020");
    expect(chatMessageText({ ...driver!, type: "photo", location: null })).toBe("Fotografia");
  });
});

describe("addressText", () => {
  it("joins street, city and the reference point when there is one", () => {
    expect(
      addressText({ street: "Rua A", city: "Luanda", referencePoint: "Perto do mercado" }),
    ).toBe("Rua A, Luanda (Perto do mercado)");
    expect(addressText({ street: "Rua A", city: null, referencePoint: "" })).toBe("Rua A");
  });
});
