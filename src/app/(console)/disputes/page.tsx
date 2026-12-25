import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { DisputeFilters, DisputeList, listDisputes, parseDisputeFilter } from "@/features/disputes";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Disputas" };

interface DisputesPageProps {
  searchParams: Promise<{ status?: SearchParamValue }>;
}

export default async function DisputesPage({ searchParams }: Readonly<DisputesPageProps>) {
  const input = { status: firstParam((await searchParams).status) };
  const { filter } = parseDisputeFilter(input);
  const result = await listDisputes(input);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Disputas"
        description="Os tickets que os clientes abrem depois da entrega: a consola passa-os a em análise ou resolve-os, e o backend avisa o cliente."
      />
      <DisputeFilters filter={filter} />
      <DisputeList result={result} filter={filter} />
    </div>
  );
}
