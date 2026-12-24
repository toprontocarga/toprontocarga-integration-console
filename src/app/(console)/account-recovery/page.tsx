import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { AccountRecoveryView } from "@/features/account-recovery";
import { findUsers } from "@/features/users";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Recuperação de conta" };

interface AccountRecoveryPageProps {
  searchParams: Promise<{ q?: SearchParamValue }>;
}

export default async function AccountRecoveryPage({
  searchParams,
}: Readonly<AccountRecoveryPageProps>) {
  const { q } = await searchParams;
  const search = await findUsers(firstParam(q));

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Recuperação de conta"
        description="Para o cliente que perdeu o número: a consola faz de suporte e envia o código para o número novo."
      />
      <AccountRecoveryView search={search} />
    </div>
  );
}
