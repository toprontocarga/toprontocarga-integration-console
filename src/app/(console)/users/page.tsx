import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { findUsers, UsersView } from "@/features/users";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Utilizadores" };

interface UsersPageProps {
  searchParams: Promise<{ q?: SearchParamValue }>;
}

export default async function UsersPage({ searchParams }: Readonly<UsersPageProps>) {
  const { q } = await searchParams;
  const search = await findUsers(firstParam(q));

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Utilizadores"
        description="Encontra a conta de teste e vê porque está parada: registo, KYC, carteira, motorista e veículo."
      />
      <UsersView search={search} />
    </div>
  );
}
