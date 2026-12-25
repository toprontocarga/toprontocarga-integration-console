import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  FREIGHT_REF_HINT,
  FreightFilters,
  FreightList,
  freightHref,
  listFreights,
  parseFreightFilter,
  parseFreightRef,
} from "@/features/freights";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Fretes" };

interface FreightsPageProps {
  searchParams: Promise<{
    ref?: SearchParamValue;
    status?: SearchParamValue;
    userId?: SearchParamValue;
  }>;
}

export default async function FreightsPage({ searchParams }: Readonly<FreightsPageProps>) {
  const params = await searchParams;
  const typedReference = firstParam(params.ref)?.trim();
  const reference = typedReference ? parseFreightRef(typedReference) : null;
  // "Abrir frete" submits here: a valid code goes straight to the freight's page
  if (reference) redirect(freightHref(reference));

  const input = { status: firstParam(params.status), userId: firstParam(params.userId) };
  const { filter } = parseFreightFilter(input);
  const result = await listFreights(input);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Fretes"
        description="Os fretes das contas de teste, dos mais recentes para os mais antigos, com o histórico, os pagamentos, o código de entrega e o chat."
      />
      <FreightFilters
        filter={filter}
        typedReference={typedReference}
        referenceError={typedReference ? FREIGHT_REF_HINT : undefined}
      />
      <FreightList
        result={result}
        emptyMessage={
          filter.userId
            ? "Esta conta ainda não enviou nem conduziu fretes com este estado."
            : "Nenhum frete com este estado."
        }
      />
    </div>
  );
}
