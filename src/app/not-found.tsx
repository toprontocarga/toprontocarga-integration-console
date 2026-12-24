import { ROUTES } from "@/constants/routes";
import { Badge } from "@/components/ui/Badge";
import { PageTitle, PageDescription } from "@/components/ui/Typography";
import { ButtonLink } from "@/components/ui/ButtonLink";

export default function NotFound() {
  return (
    <main className="bg-surface-muted flex min-h-screen flex-col items-center justify-center px-6 py-12 text-center">
      <div className="border-border bg-surface w-full max-w-md rounded-2xl border p-8 shadow-xs">
        <Badge variant="warning" className="px-3 py-1 text-xs font-semibold">
          404
        </Badge>
        <PageTitle as="h1" className="mt-4">
          Página não encontrada
        </PageTitle>
        <PageDescription className="mt-2">
          Esta página não existe ou ainda não chegou a esta versão da consola.
        </PageDescription>
        <div className="mt-6 flex justify-center">
          <ButtonLink href={ROUTES.overview} size="md" rounded="lg" className="px-5">
            Ir para a visão geral
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
