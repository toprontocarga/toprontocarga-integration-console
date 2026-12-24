import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { AdminSessionStatus } from "../types";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BodyText, MutedText, SectionTitle } from "@/components/ui/Typography";

export interface AdminSessionCardProps {
  session: AdminSessionStatus;
}

/** Whether the console's service admin can act on the backend, and as whom. */
export function AdminSessionCard({ session }: Readonly<AdminSessionCardProps>) {
  const isActive = session.status === "active";
  const Icon = isActive ? ShieldCheck : ShieldAlert;

  return (
    <Card className="flex items-start gap-4 p-5" role="group" aria-labelledby="admin-session-title">
      <span
        className={
          isActive
            ? "bg-success-soft text-success flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            : "bg-error-light text-error flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        }
      >
        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </span>

      <div className="flex min-w-0 flex-col gap-1">
        <SectionTitle as="h3" id="admin-session-title">
          {isActive ? "Sessão admin ativa" : "Sem sessão admin"}
        </SectionTitle>

        {session.status === "active" ? (
          <>
            <BodyText className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{session.fullName}</span>
              <span className="text-text-muted">{session.email}</span>
              {session.adminRole && <Badge variant="primary">{session.adminRole}</Badge>}
            </BodyText>
            <MutedText as="p">
              A consola age como este administrador nas aprovações, pagamentos e simulações.
            </MutedText>
          </>
        ) : (
          <>
            <BodyText className="text-error">{session.message}</BodyText>
            <MutedText as="p">
              Confirma CONSOLE_ADMIN_EMAIL, CONSOLE_ADMIN_PASSWORD e CONSOLE_ADMIN_TOTP_SECRET no
              ambiente da consola.
            </MutedText>
          </>
        )}
      </div>
    </Card>
  );
}
