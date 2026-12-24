import { describe, expect, it } from "vitest";
import { formatCurrency, formatDateTime, formatTime } from "@/lib/utils";

// Intl separates groups and the currency with non-breaking spaces
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatCurrency", () => {
  it("reads integer cents and shows kwanzas", () => {
    expect(plain(formatCurrency(450000))).toBe("4 500,00 Kz");
    expect(plain(formatCurrency(5))).toBe("0,05 Kz");
  });
});

describe("formatDateTime", () => {
  it("shows UTC instants in Luanda time", () => {
    const text = formatDateTime("2026-05-13T23:30:00Z");
    expect(text).toContain("14/05/2026");
    expect(text).toContain("00:30");
  });
});

describe("formatTime", () => {
  it("shows the time with seconds in Luanda time", () => {
    expect(formatTime(new Date("2026-05-13T13:05:09Z"))).toBe("14:05:09");
  });
});
