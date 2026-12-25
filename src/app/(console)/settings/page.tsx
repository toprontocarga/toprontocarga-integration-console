import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { parseCatalogSection, parseRequirementRole } from "@/features/catalogs";
import {
  getSettingsTab,
  parseSettingsTab,
  parseWalletType,
  SettingsTabs,
  SettingsView,
} from "@/features/settings";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Configurações" };

interface SettingsPageProps {
  searchParams: Promise<{
    tab?: SearchParamValue;
    wallet?: SearchParamValue;
    catalog?: SearchParamValue;
    role?: SearchParamValue;
  }>;
}

export default async function SettingsPage({ searchParams }: Readonly<SettingsPageProps>) {
  const params = await searchParams;
  const tab = parseSettingsTab(firstParam(params.tab));
  const data = await getSettingsTab(tab, {
    walletType: parseWalletType(firstParam(params.wallet)),
    catalogSection: parseCatalogSection(firstParam(params.catalog)),
    requirementRole: parseRequirementRole(firstParam(params.role)),
  });

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Configurações"
        description="As configurações base que as apps leem do backend. Cada gravação chama a rota real do admin e aplica-se de imediato em hml."
      />
      <SettingsTabs activeTab={tab} />
      <SettingsView data={data} />
    </div>
  );
}
