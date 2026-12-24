import { describe, it, expect } from "vitest";
import { buildReport } from "@/tests/fixtures/api-health";
import { formatUptime, summarizeApiHealth } from "../utils";

describe("summarizeApiHealth", () => {
  it("is up only when every API is up and the admin session works", () => {
    expect(summarizeApiHealth(buildReport())).toEqual({ overall: "up", upCount: 4, total: 4 });
  });

  it("is degraded when the admin session fails", () => {
    const report = buildReport({ adminSession: { status: "error", message: "Sem sessão" } });
    expect(summarizeApiHealth(report).overall).toBe("degraded");
  });

  it("is degraded when an API has no database", () => {
    const report = buildReport({ statuses: { business: "degraded" } });
    expect(summarizeApiHealth(report)).toEqual({ overall: "degraded", upCount: 3, total: 4 });
  });

  it("is down as soon as one API is down", () => {
    const report = buildReport({ statuses: { driver: "down", business: "degraded" } });
    expect(summarizeApiHealth(report)).toEqual({ overall: "down", upCount: 2, total: 4 });
  });
});

describe("formatUptime", () => {
  it.each([
    [0, "0 s"],
    [45.7, "45 s"],
    [720, "12 min"],
    [18_180, "5 h 3 min"],
    [187_200, "2 d 4 h"],
  ])("formats %d s as %s", (seconds, expected) => {
    expect(formatUptime(seconds)).toBe(expected);
  });
});
