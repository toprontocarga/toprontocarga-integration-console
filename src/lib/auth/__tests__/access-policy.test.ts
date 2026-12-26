import { describe, expect, it } from "vitest";
import { decideAccess, loginPathFor } from "../access-policy";

const page = (pathname: string, search = "") => ({ pathname, search, isServerAction: false });

describe("decideAccess", () => {
  it("sends a page without a session to the login, remembering where to come back", () => {
    expect(decideAccess(page("/personas", "?kind=DRIVER"), false)).toEqual({
      kind: "redirect",
      location: "/login?next=%2Fpersonas%3Fkind%3DDRIVER",
    });
    expect(decideAccess(page("/"), false)).toEqual({ kind: "redirect", location: "/login" });
  });

  it("answers 401 to API routes and Server Actions without a session", () => {
    expect(decideAccess(page("/api/outbox"), false)).toEqual({ kind: "deny" });
    expect(decideAccess({ ...page("/payments"), isServerAction: true }, false)).toEqual({
      kind: "deny",
    });
  });

  it("leaves the healthcheck and the login page open", () => {
    expect(decideAccess(page("/api/health"), false)).toEqual({ kind: "allow" });
    expect(decideAccess(page("/login"), false)).toEqual({ kind: "allow" });
    // The login form posts its Server Action to /login
    expect(decideAccess({ ...page("/login"), isServerAction: true }, false)).toEqual({
      kind: "allow",
    });
  });

  it("lets a session through, and takes it past the login page", () => {
    expect(decideAccess(page("/payments"), true)).toEqual({ kind: "allow" });
    expect(decideAccess(page("/api/outbox"), true)).toEqual({ kind: "allow" });
    expect(decideAccess(page("/login", "?next=%2Fsettings"), true)).toEqual({
      kind: "redirect",
      location: "/settings",
    });
    expect(decideAccess(page("/login", "?next=https://evil.example"), true)).toEqual({
      kind: "redirect",
      location: "/",
    });
  });
});

describe("loginPathFor", () => {
  it("adds `next` only when it is not the overview", () => {
    expect(loginPathFor("/")).toBe("/login");
    expect(loginPathFor("/outbox")).toBe("/login?next=%2Foutbox");
  });
});
