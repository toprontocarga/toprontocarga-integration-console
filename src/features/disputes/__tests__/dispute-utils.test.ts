import { describe, expect, it } from "vitest";
import { disputeStatusFormSchema } from "../schemas/dispute.schema";
import {
  disputeResolutionLabel,
  disputeStatusLabel,
  disputeStatusVariant,
  disputesHref,
  disputeTypeLabel,
  nextDisputeStatuses,
  parseDisputeFilter,
} from "../utils";

describe("dispute utils", () => {
  it("follows the backend's transitions", () => {
    expect(nextDisputeStatuses("OPEN")).toEqual(["IN_REVIEW", "RESOLVED"]);
    expect(nextDisputeStatuses("IN_REVIEW")).toEqual(["RESOLVED"]);
    expect(nextDisputeStatuses("RESOLVED")).toEqual([]);
    expect(nextDisputeStatuses("UNKNOWN")).toEqual([]);
  });

  it("labels known values and shows unknown ones as they came", () => {
    expect(disputeStatusLabel("IN_REVIEW")).toBe("Em análise");
    expect(disputeTypeLabel("DAMAGED_GOODS")).toBe("Mercadoria danificada");
    expect(disputeResolutionLabel("REPORT_ONLY")).toBe("Só reportar");
    expect(disputeTypeLabel("NEW_TYPE")).toBe("NEW_TYPE");
    expect(disputeStatusVariant("NEW")).toBe("default");
  });

  it("reads the filter and requires the decision to resolve", () => {
    expect(disputesHref({ status: "RESOLVED" })).toBe("/disputes?status=RESOLVED");
    expect(disputesHref()).toBe("/disputes");
    expect(parseDisputeFilter({ status: "CLOSED" })).toEqual({
      success: false,
      filter: {},
      message: "Estado de ticket desconhecido.",
    });
    expect(disputeStatusFormSchema.safeParse({ status: "IN_REVIEW" }).success).toBe(true);
    const resolved = disputeStatusFormSchema.safeParse({ status: "RESOLVED", note: "  " });
    expect(resolved.success).toBe(false);
    expect(resolved.error?.issues[0]).toMatchObject({
      path: ["note"],
      message: "Indica a decisão tomada para resolver o ticket.",
    });
    expect(disputeStatusFormSchema.safeParse({ status: "OPEN" }).error?.issues[0]?.message).toBe(
      "Escolhe o novo estado do ticket.",
    );
  });
});
