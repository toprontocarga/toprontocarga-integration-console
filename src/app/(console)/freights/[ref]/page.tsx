import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";
import { FreightDetailView, getFreight, getFreightChat } from "@/features/freights";

interface FreightPageProps {
  params: Promise<{ ref: string }>;
}

export async function generateMetadata({ params }: FreightPageProps): Promise<Metadata> {
  const { ref } = await params;
  return { title: `Frete ${ref}` };
}

export default async function FreightPage({ params }: Readonly<FreightPageProps>) {
  const { ref } = await params;
  const result = await getFreight(ref);
  if (result.status === "not-found") notFound();

  const backLink = (
    <ButtonLink href={ROUTES.freights} variant="outline" size="sm" rounded="lg" fullWidth={false}>
      Todos os fretes
    </ButtonLink>
  );

  if (result.status === "error") {
    return (
      <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
        <PageHeader title="Frete" actions={backLink} />
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="Não foi possível carregar o frete"
          description={result.message}
        />
      </div>
    );
  }

  const chat = await getFreightChat(result.freight.id);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title={`Frete ${result.freight.trackingCode}`}
        description="O frete como o suporte o vê. Atualiza para ver os passos que as apps entretanto deram."
        actions={backLink}
      />
      <FreightDetailView freight={result.freight} chat={chat} />
    </div>
  );
}
