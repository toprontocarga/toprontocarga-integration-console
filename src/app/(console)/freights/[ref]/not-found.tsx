import { PackageSearch } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";

export default function FreightNotFound() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <EmptyState
        icon={<PackageSearch className="size-6" aria-hidden="true" />}
        title="Frete não encontrado"
        description="Nenhum frete tem este código de seguimento ou ID."
        action={
          <ButtonLink href={ROUTES.freights} size="md" rounded="lg" fullWidth={false}>
            Ver os fretes
          </ButtonLink>
        }
      />
    </div>
  );
}
