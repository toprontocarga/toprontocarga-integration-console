import type { CatalogSectionData } from "../types";
import { catalogStyles } from "./catalog.styles";
import { CargoTypesSection } from "./CargoTypesSection";
import { CatalogSectionTabs } from "./CatalogSectionTabs";
import { CouponsSection } from "./CouponsSection";
import { DocumentRequirementsSection } from "./DocumentRequirementsSection";
import { DocumentTypesSection } from "./DocumentTypesSection";
import { ServiceLevelsSection } from "./ServiceLevelsSection";
import { ShipmentTypesSection } from "./ShipmentTypesSection";
import { VehicleTypesSection } from "./VehicleTypesSection";

function ActiveSection({ data }: Readonly<{ data: CatalogSectionData }>) {
  switch (data.section) {
    case "vehicle-types":
      return <VehicleTypesSection result={data.vehicleTypes} />;
    case "cargo-types":
      return <CargoTypesSection cargoTypes={data.cargoTypes} vehicleTypes={data.vehicleTypes} />;
    case "shipment-types":
      return <ShipmentTypesSection result={data.shipmentTypes} />;
    case "document-types":
      return <DocumentTypesSection result={data.documentTypes} />;
    case "document-requirements":
      return (
        <DocumentRequirementsSection
          role={data.role}
          requirements={data.requirements}
          documentTypes={data.documentTypes}
          vehicleTypes={data.vehicleTypes}
        />
      );
    case "coupons":
      return <CouponsSection result={data.coupons} readAt={data.readAt} />;
    case "service-levels":
      return <ServiceLevelsSection result={data.serviceLevels} />;
  }
}

/**
 * The base catalogs the apps read, with every item (also the inactive ones): create, edit,
 * activate and deactivate through the admin routes of the backend.
 */
export function CatalogView({ data }: Readonly<{ data: CatalogSectionData }>) {
  return (
    <div className={catalogStyles.section}>
      <CatalogSectionTabs activeSection={data.section} />
      <ActiveSection data={data} />
    </div>
  );
}
