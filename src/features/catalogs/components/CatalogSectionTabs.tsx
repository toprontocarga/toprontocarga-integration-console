import { LinkTabs } from "@/components/ui/LinkTabs";
import { ROUTES } from "@/constants/routes";
import { CATALOG_SECTIONS } from "../constants";
import type { CatalogSectionId } from "../types";

/** One sub-tab per catalog; the active one lives in `?catalog=`. */
export function CatalogSectionTabs({
  activeSection,
}: Readonly<{ activeSection: CatalogSectionId }>) {
  const tabs = CATALOG_SECTIONS.map((section) => ({
    id: section.id,
    label: section.label,
    href: `${ROUTES.settings}?tab=catalog&catalog=${section.id}`,
  }));
  return (
    <LinkTabs tabs={tabs} activeTab={activeSection} label="Catálogos" variant="pill" size="sm" />
  );
}
