import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  IncidentFilters,
  IncidentList,
  listIncidents,
  parseIncidentFilter,
} from "@/features/incidents";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Incidentes" };

interface IncidentsPageProps {
  searchParams: Promise<{
    status?: SearchParamValue;
    severity?: SearchParamValue;
    emergency?: SearchParamValue;
  }>;
}

export default async function IncidentsPage({ searchParams }: Readonly<IncidentsPageProps>) {
  const params = await searchParams;
  const input = {
    status: firstParam(params.status),
    severity: firstParam(params.severity),
    emergency: firstParam(params.emergency),
  };
  const { filter } = parseIncidentFilter(input);
  const result = await listIncidents(input);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Incidentes"
        description="Os incidentes que os motoristas relatam durante as viagens (acidente, avaria, roubo, cliente ausente…), só para consulta."
      />
      <IncidentFilters filter={filter} />
      <IncidentList result={result} />
    </div>
  );
}
