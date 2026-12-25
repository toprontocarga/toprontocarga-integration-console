import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionTitle } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import { FreightList, listFreights } from "@/features/freights";
import { accountFreightsHref, fullName, getUser, UserProfileView } from "@/features/users";

export const metadata: Metadata = { title: "Conta" };

interface UserPageProps {
  params: Promise<{ id: string }>;
}

export default async function UserPage({ params }: Readonly<UserPageProps>) {
  const { id } = await params;
  const [result, freights] = await Promise.all([getUser(id), listFreights({ userId: id })]);
  if (result.status === "not-found") notFound();

  const backLink = (
    <ButtonLink href={ROUTES.users} variant="outline" size="sm" rounded="lg" fullWidth={false}>
      Procurar outra conta
    </ButtonLink>
  );

  if (result.status === "error") {
    return (
      <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
        <PageHeader title="Conta" actions={backLink} />
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="Não foi possível carregar a conta"
          description={result.message}
        />
      </div>
    );
  }

  const { user } = result;
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title={fullName(user)}
        description="Estado da conta de teste e as páginas da consola que resolvem cada pendente."
        actions={backLink}
      />
      <UserProfileView user={user} />
      <section className="flex flex-col gap-3" aria-labelledby="user-freights-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle id="user-freights-title">Fretes recentes</SectionTitle>
          <ButtonLink
            href={accountFreightsHref(user.id)}
            variant="outline"
            size="sm"
            rounded="md"
            fullWidth={false}
          >
            Filtrar por estado
          </ButtonLink>
        </div>
        <FreightList
          result={freights}
          emptyMessage="Esta conta ainda não enviou nem conduziu fretes."
        />
      </section>
    </div>
  );
}
