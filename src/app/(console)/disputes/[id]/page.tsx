import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";
import { DisputeDetailView, getDispute } from "@/features/disputes";

export const metadata: Metadata = { title: "Disputa" };

interface DisputePageProps {
  params: Promise<{ id: string }>;
}

export default async function DisputePage({ params }: Readonly<DisputePageProps>) {
  const { id } = await params;
  const result = await getDispute(id);
  if (result.status === "not-found") notFound();

  const backLink = (
    <ButtonLink href={ROUTES.disputes} variant="outline" size="sm" rounded="lg" fullWidth={false}>
      Todas as disputas
    </ButtonLink>
  );

  if (result.status === "error") {
    return (
      <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
        <PageHeader title="Disputa" actions={backLink} />
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="Não foi possível carregar a disputa"
          description={result.message}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title={`Disputa ${result.dispute.code}`}
        description="O que o cliente reportou, as provas e o histórico. Mudar o estado avisa o cliente."
        actions={backLink}
      />
      <DisputeDetailView dispute={result.dispute} />
    </div>
  );
}
