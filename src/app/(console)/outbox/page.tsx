import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { getOutboxMessages, OutboxFilters, OutboxView, parseOutboxFilter } from "@/features/outbox";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Caixa de saída" };

interface OutboxPageProps {
  searchParams: Promise<{ to?: SearchParamValue; channel?: SearchParamValue }>;
}

export default async function OutboxPage({ searchParams }: Readonly<OutboxPageProps>) {
  const params = await searchParams;
  const input = { to: firstParam(params.to), channel: firstParam(params.channel) };
  const { filter } = parseOutboxFilter(input);
  const result = await getOutboxMessages(input);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Caixa de saída"
        description="Os SMS e emails que o backend enviou nas últimas 24 horas, com os códigos de registo, login, recuperação e entrega."
      />
      <OutboxFilters filter={filter} typedRecipient={input.to} />
      <OutboxView filter={filter} result={result} />
    </div>
  );
}
