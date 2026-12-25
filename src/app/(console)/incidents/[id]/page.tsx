import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";
import { getIncident, IncidentDetailView } from "@/features/incidents";

export const metadata: Metadata = { title: "Incidente" };

interface IncidentPageProps {
  params: Promise<{ id: string }>;
}

export default async function IncidentPage({ params }: Readonly<IncidentPageProps>) {
  const { id } = await params;
  const result = await getIncident(id);
  if (result.status === "not-found") notFound();

  const backLink = (
    <ButtonLink href={ROUTES.incidents} variant="outline" size="sm" rounded="lg" fullWidth={false}>
      Todos os incidentes
    </ButtonLink>
  );

  if (result.status === "error") {
    return (
      <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
        <PageHeader title="Incidente" actions={backLink} />
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="Não foi possível carregar o incidente"
          description={result.message}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title={`Incidente ${result.incident.code}`}
        description="O que o motorista relatou, onde e com que gravidade."
        actions={backLink}
      />
      <IncidentDetailView incident={result.incident} />
    </div>
  );
}
