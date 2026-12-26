import Image from "next/image";
import { EnvironmentBadge } from "@/components/layout/EnvironmentBadge";
import { Card } from "@/components/ui/Card";
import { MutedText, PageTitle } from "@/components/ui/Typography";
import { login } from "../actions/login";
import { LoginForm } from "./LoginForm";

export interface LoginViewProps {
  environmentLabel: string;
  nextPath: string;
}

/** Login page: the console has one user per team (see `CONSOLE_USERS`). */
export function LoginView({ environmentLabel, nextPath }: Readonly<LoginViewProps>) {
  return (
    <main className="bg-surface-muted flex min-h-screen items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center justify-between">
          <Image
            src="/img/topronto.png"
            alt="ToPronto Carga"
            width={110}
            height={44}
            className="h-auto w-27.5 object-contain"
            priority
          />
          <EnvironmentBadge label={environmentLabel} />
        </div>
        <Card className="flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-1">
            <PageTitle>Consola de integração</PageTitle>
            <MutedText as="p">Entra com o utilizador da tua equipa.</MutedText>
          </div>
          <LoginForm action={login} nextPath={nextPath} />
        </Card>
      </div>
    </main>
  );
}
