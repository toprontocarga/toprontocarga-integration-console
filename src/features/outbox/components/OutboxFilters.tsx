import Form from "next/form";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { ROUTES } from "@/constants/routes";
import { OUTBOX_CHANNEL_TABS } from "../constants";
import type { OutboxFilter } from "../types";
import { channelTabHref } from "../utils";

export interface OutboxFiltersProps {
  filter: OutboxFilter;
  /** Recipient as typed, kept in the box even when it was refused. */
  typedRecipient?: string;
}

/**
 * Recipient box and channel tabs. Both live in the URL (`?to=&channel=`): the page renders the
 * first list on the server and the team can share the link.
 */
export function OutboxFilters({ filter, typedRecipient }: Readonly<OutboxFiltersProps>) {
  return (
    <div className="flex flex-col gap-4">
      <Form action={ROUTES.outbox} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {filter.channel && <input type="hidden" name="channel" value={filter.channel} />}
        <Input
          name="to"
          type="search"
          label="Destinatário"
          placeholder="923 456 789 ou nome@exemplo.ao"
          defaultValue={typedRecipient ?? filter.to}
          aria-describedby="outbox-recipient-hint"
          autoComplete="off"
          wrapperClassName="sm:max-w-md"
        />
        <Button
          fullWidth={false}
          type="submit"
          size="md"
          leftIcon={<Filter className="size-4" aria-hidden />}
        >
          Filtrar
        </Button>
        <p id="outbox-recipient-hint" className="sr-only">
          O fim do número de telefone ou parte do email, pelo menos 3 caracteres. Vazio mostra todas
          as mensagens.
        </p>
      </Form>
      <LinkTabs
        label="Canal"
        variant="pill"
        size="sm"
        className="self-start"
        activeTab={filter.channel ?? "all"}
        tabs={OUTBOX_CHANNEL_TABS.map((tab) => ({
          id: tab.id,
          label: tab.label,
          href: channelTabHref(typedRecipient ?? filter.to, tab.id),
        }))}
      />
    </div>
  );
}
