import { Scale } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";

export default function DisputeNotFound() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <EmptyState
        icon={<Scale className="size-6" aria-hidden="true" />}
        title="Disputa não encontrada"
        description="Nenhum ticket de disputa tem este ID."
        action={
          <ButtonLink href={ROUTES.disputes} size="md" rounded="lg" fullWidth={false}>
            Ver as disputas
          </ButtonLink>
        }
      />
    </div>
  );
}
