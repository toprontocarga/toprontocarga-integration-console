// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import {
  getSettingsTab,
  type SettingsSelection,
} from "@/features/settings/queries/get-settings-tab";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

const selection = (overrides: Partial<SettingsSelection> = {}): SettingsSelection => ({
  walletType: "CUSTOMER",
  catalogSection: "vehicle-types",
  requirementRole: "DRIVER",
  ...overrides,
});

describe("getSettingsTab", () => {
  it("loads the operational parameters", async () => {
    const data = await getSettingsTab("operational", selection());

    expect(data.tab).toBe("operational");
    if (data.tab !== "operational" || data.settings.status !== "ok") throw new Error("no data");
    expect(data.settings.value.map((setting) => setting.name)).toContain("matchingInitialRadiusKm");
  });

  it("loads the commission rate", async () => {
    const data = await getSettingsTab("commission", selection());
    expect(data).toEqual({
      tab: "commission",
      commission: {
        status: "ok",
        value: { commissionRate: 0.15, updatedByAdminId: null, updatedAt: null },
      },
    });
  });

  it("loads the overview and the history of the chosen wallet type", async () => {
    const data = await getSettingsTab("wallet-limits", selection());

    if (data.tab !== "wallet-limits") throw new Error("wrong tab");
    expect(data.walletType).toBe("CUSTOMER");
    expect(data.overview.status === "ok" && data.overview.value).toHaveLength(3);
    expect(data.history.status === "ok" && data.history.value.map((v) => v.version)).toEqual([1]);
  });

  it("reads only the chosen catalog sub-tab", async () => {
    const data = await getSettingsTab("catalog", selection({ catalogSection: "shipment-types" }));

    if (data.tab !== "catalog" || data.catalog.section !== "shipment-types") {
      throw new Error("wrong section");
    }
    expect(
      data.catalog.shipmentTypes.status === "ok" &&
        data.catalog.shipmentTypes.value.map((shipment) => shipment.code),
    ).toEqual(["urbano", "interprovincial", "expresso"]);
  });

  it("keeps a failing read as an error with the backend message", async () => {
    server.use(
      http.get("*/api/v1/admin/payments/wallet-limits/:walletType/history", () =>
        problem(403, "FORBIDDEN", "Sem permissão para ver o histórico."),
      ),
    );

    const data = await getSettingsTab("wallet-limits", selection({ walletType: "DRIVER" }));

    if (data.tab !== "wallet-limits") throw new Error("wrong tab");
    expect(data.overview.status).toBe("ok");
    expect(data.history).toEqual({
      status: "error",
      message: "Sem permissão para ver o histórico.",
    });
  });
});
