// @vitest-environment node
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { getCatalogSection } from "@/features/catalogs/queries/get-catalog-section";
import type { CatalogSectionData } from "@/features/catalogs/types";
import type { LoadResult } from "@/lib/api/load-result";
import { problem } from "@/tests/mocks/envelope";
import { server } from "@/tests/mocks/node";

function value<T>(result: LoadResult<T>): T {
  if (result.status !== "ok") throw new Error(result.message);
  return result.value;
}

function section<S extends CatalogSectionData["section"]>(
  data: CatalogSectionData,
  id: S,
): Extract<CatalogSectionData, { section: S }> {
  if (data.section !== id) throw new Error(`expected ${id}, got ${data.section}`);
  return data as Extract<CatalogSectionData, { section: S }>;
}

describe("getCatalogSection", () => {
  it("reads the vehicle types with their tariff in cents and their usage", async () => {
    const data = section(await getCatalogSection("vehicle-types", "DRIVER"), "vehicle-types");
    const camiao = value(data.vehicleTypes).find((type) => type.code === "camiao");

    expect(camiao).toMatchObject({
      basePriceCents: 2_500_000,
      pricePerKmCents: 220_000,
      hasTariff: true,
      usage: { onlyCompatibleForCargoTypeCodes: ["FTL"] },
    });
  });

  it("reads the cargo types with the vehicle types they can choose from", async () => {
    const data = section(await getCatalogSection("cargo-types", "DRIVER"), "cargo-types");

    expect(value(data.cargoTypes).map((cargo) => [cargo.code, cargo.isSystemCode])).toEqual([
      ["medio", true],
      ["FTL", false],
    ]);
    expect(value(data.vehicleTypes)).toHaveLength(3);
  });

  it("reads the document types and the shipment types, inactive ones included", async () => {
    const documents = section(
      await getCatalogSection("document-types", "DRIVER"),
      "document-types",
    );
    expect(value(documents.documentTypes).map((type) => type.code)).toContain("passaporte");

    const shipments = section(
      await getCatalogSection("shipment-types", "DRIVER"),
      "shipment-types",
    );
    expect(value(shipments.shipmentTypes).find((type) => !type.isActive)?.code).toBe("expresso");
  });

  it("reads the driver sets with the vehicle types", async () => {
    const data = section(
      await getCatalogSection("document-requirements", "DRIVER"),
      "document-requirements",
    );

    expect(data.role).toBe("DRIVER");
    expect(value(data.requirements).groups.map((group) => group.vehicleTypeCode)).toEqual([
      null,
      "camiao",
    ]);
    expect(value(data.vehicleTypes)).toHaveLength(3);
    expect(value(data.documentTypes)).toHaveLength(4);
  });

  it("does not read the vehicle types for the customer KYC", async () => {
    server.use(
      http.get("*/api/v1/admin/catalog/vehicle-types", () =>
        problem(500, "INTERNAL", "Não devia ser lido."),
      ),
    );
    const data = section(
      await getCatalogSection("document-requirements", "CUSTOMER"),
      "document-requirements",
    );

    expect(data.vehicleTypes).toEqual({ status: "ok", value: [] });
    expect(value(data.requirements).groups[0]?.documents.map((d) => d.documentTypeCode)).toEqual([
      "passaporte",
    ]);
  });

  it("reads the coupons with the moment of the read", async () => {
    const before = Date.now();
    const data = section(await getCatalogSection("coupons", "DRIVER"), "coupons");

    expect(data.readAt).toBeGreaterThanOrEqual(before);
    expect(value(data.coupons).map((coupon) => [coupon.code, coupon.availability])).toEqual([
      ["BEMVINDO10", "AVAILABLE"],
      ["VELHO5", "INACTIVE"],
    ]);
  });

  it("reads the service levels from the customer catalog", async () => {
    const data = section(await getCatalogSection("service-levels", "DRIVER"), "service-levels");
    expect(value(data.serviceLevels)).toEqual([
      { code: "regular", name: "Regular", urgencyFeeCents: 0 },
      { code: "same_day", name: "Mesmo Dia", urgencyFeeCents: 150_000 },
      { code: "express", name: "Express", urgencyFeeCents: 250_000 },
      { code: "instant", name: "Instantâneo", urgencyFeeCents: 400_000 },
    ]);
  });

  it("keeps a failing read as an error with the backend message", async () => {
    server.use(
      http.get("*/api/v1/admin/catalog/coupons", () =>
        problem(403, "FORBIDDEN", "Sem permissão para os cupões."),
      ),
    );
    const data = section(await getCatalogSection("coupons", "DRIVER"), "coupons");
    expect(data.coupons).toEqual({ status: "error", message: "Sem permissão para os cupões." });
  });
});
