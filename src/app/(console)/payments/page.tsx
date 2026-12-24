import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { PaymentsView } from "@/features/payments";
import { findUsers } from "@/features/users";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Pagamentos" };

interface PaymentsPageProps {
  searchParams: Promise<{ q?: SearchParamValue }>;
}

export default async function PaymentsPage({ searchParams }: Readonly<PaymentsPageProps>) {
  const { q } = await searchParams;
  const search = await findUsers(firstParam(q));

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Pagamentos"
        description="A consola faz de fornecedor de pagamentos: confirma ou falha carregamentos e conclui ou falha transferências de levantamento."
      />
      <PaymentsView search={search} />
    </div>
  );
}
