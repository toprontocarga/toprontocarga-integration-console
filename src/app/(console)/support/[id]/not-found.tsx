import { Headset } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";

export default function SupportConversationNotFound() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <EmptyState
        icon={<Headset className="size-6" aria-hidden="true" />}
        title="Conversa não encontrada"
        description="Nenhuma conversa de suporte tem este ID."
        action={
          <ButtonLink href={ROUTES.support} size="md" rounded="lg" fullWidth={false}>
            Ver a fila de suporte
          </ButtonLink>
        }
      />
    </div>
  );
}
