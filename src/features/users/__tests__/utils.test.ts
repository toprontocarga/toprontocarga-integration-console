import { describe, expect, it } from "vitest";
import {
  driverPositionText,
  driverSuspensionText,
  fullName,
  parseUserSearch,
  verificationNote,
} from "@/features/users/utils";

describe("parseUserSearch", () => {
  it("reads a UUID as the user id", () => {
    expect(parseUserSearch(" 0F1E2D3C-0000-4000-8000-000000000001 ")).toEqual({
      userId: "0f1e2d3c-0000-4000-8000-000000000001",
    });
  });

  it("reads anything with @ as an email", () => {
    expect(parseUserSearch("Ana@Teste.ao")).toEqual({ email: "ana@teste.ao" });
  });

  it("reads 6 or more digits as a phone, ignoring spaces, + and dashes", () => {
    expect(parseUserSearch("+244 923-000-111")).toEqual({ phone: "244923000111" });
    expect(parseUserSearch("000111")).toEqual({ phone: "000111" });
  });

  it.each(["ana", "12345", "@", "92 3a"])("refuses %j", (term) => {
    expect(parseUserSearch(term)).toBeNull();
  });
});

describe("fullName", () => {
  it("joins first and last name", () => {
    expect(fullName({ firstName: "Ana", lastName: "Lopes" })).toBe("Ana Lopes");
  });
});

describe("verificationNote", () => {
  const base = {
    id: "v-1",
    documentTypeCode: "BI",
    documentTypeName: "Bilhete de Identidade",
    status: "IN_REVIEW",
    hasSelfie: true,
    requiresManualReview: false,
    manualReviewReason: null,
    rejectionReason: null,
    expirationDate: null,
    createdAt: "2026-12-24T09:30:00.000Z",
  };

  it("prefers the rejection reason, then the manual review reason", () => {
    expect(verificationNote({ ...base, rejectionReason: "Foto ilegível." })).toBe("Foto ilegível.");
    expect(
      verificationNote({ ...base, requiresManualReview: true, manualReviewReason: "BI duplicado" }),
    ).toBe("BI duplicado");
    expect(verificationNote({ ...base, requiresManualReview: true })).toBe(
      "Revisão manual pedida.",
    );
    expect(verificationNote(base)).toBe("—");
  });
});

describe("driver texts", () => {
  it("shows the position with the time it was sent", () => {
    expect(driverPositionText({ position: null })).toBe("A app ainda não enviou");
    expect(
      driverPositionText({ position: { lat: -8.83833, lng: 13.23444, updatedAt: null } }),
    ).toBe("-8.83833, 13.23444");
    expect(
      driverPositionText({
        position: { lat: -8.8, lng: 13.2, updatedAt: "2026-12-24T09:30:00.000Z" },
      }),
    ).toBe("-8.80000, 13.20000 (24/12/2026, 10:30)");
  });

  it("shows the suspension reason and its end", () => {
    const active = { isSuspended: false, suspensionReason: null, suspendedUntil: null };
    expect(driverSuspensionText(active)).toBe("Não");
    expect(driverSuspensionText({ ...active, isSuspended: true })).toBe("Sem motivo registado");
    expect(
      driverSuspensionText({
        isSuspended: true,
        suspensionReason: "Documentos expirados",
        suspendedUntil: "2026-12-31T09:00:00.000Z",
      }),
    ).toBe("Documentos expirados, até 31/12/2026, 10:00");
  });
});
