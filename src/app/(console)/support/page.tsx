import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  listSupportQueue,
  parseSupportFilter,
  SupportFilters,
  SupportLiveBar,
  SupportQueue,
} from "@/features/support";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Suporte" };

interface SupportPageProps {
  searchParams: Promise<{ status?: SearchParamValue }>;
}

export default async function SupportPage({ searchParams }: Readonly<SupportPageProps>) {
  const input = { status: firstParam((await searchParams).status) };
  const { filter } = parseSupportFilter(input);
  const result = await listSupportQueue(input);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Suporte"
        description="As conversas que as apps abrem no suporte, em direto: a consola responde como a equipa de suporte e pode encerrá-las."
      />
      <SupportLiveBar />
      <SupportFilters filter={filter} />
      <SupportQueue result={result} filter={filter} />
    </div>
  );
}
