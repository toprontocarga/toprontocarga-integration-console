import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/constants/routes";
import {
  getSupportConversation,
  SupportConversationView,
  SupportLiveBar,
} from "@/features/support";

export const metadata: Metadata = { title: "Conversa de suporte" };

interface SupportConversationPageProps {
  params: Promise<{ id: string }>;
}

export default async function SupportConversationPage({
  params,
}: Readonly<SupportConversationPageProps>) {
  const { id } = await params;
  const result = await getSupportConversation(id);
  if (result.status === "not-found") notFound();

  const backLink = (
    <ButtonLink href={ROUTES.support} variant="outline" size="sm" rounded="lg" fullWidth={false}>
      Toda a fila
    </ButtonLink>
  );

  if (result.status === "error") {
    return (
      <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
        <PageHeader title="Conversa de suporte" actions={backLink} />
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="Não foi possível carregar a conversa"
          description={result.message}
        />
      </div>
    );
  }

  const { conversation } = result;
  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title={`Conversa ${conversation.code}`}
        description="As mensagens novas aparecem em direto. Responder envia como a equipa de suporte."
        actions={backLink}
      />
      <SupportLiveBar conversationId={conversation.id} />
      <SupportConversationView conversation={conversation} />
    </div>
  );
}
