import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { catalogStyles } from "./catalog.styles";

/** A read that failed: the backend's message, in place of the list. */
export function LoadErrorState({ title, message }: Readonly<{ title: string; message: string }>) {
  return (
    <EmptyState
      icon={<CircleAlert className="size-6" aria-hidden />}
      title={title}
      description={message}
    />
  );
}

/** The form-level error (backend refusal, nothing changed), announced to screen readers. */
export function FormError({ message }: Readonly<{ message?: string }>) {
  if (!message) return null;
  return (
    <p role="alert" className={catalogStyles.formError}>
      {message}
    </p>
  );
}

export function ActiveBadge({ isActive }: Readonly<{ isActive: boolean }>) {
  return isActive ? <Badge variant="success">Ativo</Badge> : <Badge>Inativo</Badge>;
}

/** A code the backend's own code uses: it cannot be deactivated. */
export function SystemCodeBadge() {
  return (
    <Badge variant="info" title="O backend usa este código diretamente: não se desativa.">
      Usado pelo sistema
    </Badge>
  );
}

/** The code of an item, in monospace. */
export function CatalogCode({ children }: Readonly<{ children: ReactNode }>) {
  return <code className={catalogStyles.mono}>{children}</code>;
}
