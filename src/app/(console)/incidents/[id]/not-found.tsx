import { ShieldAlert } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";

export default function IncidentNotFound() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <EmptyState
        icon={<ShieldAlert className="size-6" aria-hidden="true" />}
        title="Incidente não encontrado"
        description="Nenhum incidente tem este ID."
        action={
          <ButtonLink href={ROUTES.incidents} size="md" rounded="lg" fullWidth={false}>
            Ver os incidentes
          </ButtonLink>
        }
      />
    </div>
  );
}
