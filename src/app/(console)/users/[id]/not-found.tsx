import { UserX } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";

export default function UserNotFound() {
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <EmptyState
        icon={<UserX className="size-6" aria-hidden="true" />}
        title="Conta não encontrada"
        description="Nenhuma conta de cliente, motorista ou empresa tem este ID. As contas administrativas e as eliminadas não aparecem."
        action={
          <ButtonLink href={ROUTES.users} size="md" rounded="lg" fullWidth={false}>
            Procurar contas
          </ButtonLink>
        }
      />
    </div>
  );
}
