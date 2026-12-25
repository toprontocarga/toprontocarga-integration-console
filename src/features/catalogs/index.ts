// Public API of the feature: other modules import only from here.
export { CatalogView } from "./components/CatalogView";
export { getCatalogSection } from "./queries/get-catalog-section";
export { parseCatalogSection, parseRequirementRole } from "./constants";
export type { CatalogSectionData, CatalogSectionId, DocumentRequirementRole } from "./types";
