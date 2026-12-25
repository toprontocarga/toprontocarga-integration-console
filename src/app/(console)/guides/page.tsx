import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  ApiDocsPanel,
  buildConsoleMap,
  COMMON_RECIPES,
  ConsoleMap,
  getApiDocsLinks,
  getGuideTeam,
  GuidesTabs,
  parseGuideTeam,
  POSTMAN_COLLECTION_URL,
  TeamGuide,
} from "@/features/guides";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Guias" };

interface GuidesPageProps {
  searchParams: Promise<{ team?: SearchParamValue }>;
}

export default async function GuidesPage({ searchParams }: Readonly<GuidesPageProps>) {
  const params = await searchParams;
  const team = getGuideTeam(parseGuideTeam(firstParam(params.team)));

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Guias"
        description="Como cada equipa usa a consola para testar a sua app em hml, sem pedir nada ao backend."
      />
      <GuidesTabs activeTeam={team.id} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <TeamGuide team={team} commonRecipes={COMMON_RECIPES} />
        <aside className="flex flex-col gap-6" aria-label="Documentação e mapa da consola">
          <ApiDocsPanel links={getApiDocsLinks()} postmanUrl={POSTMAN_COLLECTION_URL} />
          <ConsoleMap pages={buildConsoleMap()} />
        </aside>
      </div>
    </div>
  );
}
