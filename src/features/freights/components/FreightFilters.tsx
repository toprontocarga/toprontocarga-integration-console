import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import { userHref } from "@/features/users";
import { FREIGHT_STATUSES } from "../constants";
import type { FreightFilter } from "../types";
import { FREIGHT_REF_HINT, freightsHref } from "../utils";
import { freightStyles } from "./freights.styles";

export interface FreightFiltersProps {
  filter: FreightFilter;
  /** Reference typed in the box, kept when it was refused. */
  typedReference?: string;
  /** Why the typed reference was refused. */
  referenceError?: string;
}

/**
 * Open a freight by its code, and filter the list by status. Everything lives in the URL, so the
 * page renders on the server and the link can be shared.
 */
export function FreightFilters({
  filter,
  typedReference,
  referenceError,
}: Readonly<FreightFiltersProps>) {
  return (
    <div className={freightStyles.filters}>
      <Form action={ROUTES.freights} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Input
          name="ref"
          type="search"
          label="Abrir frete"
          placeholder="TP-20261224-AB12CD ou ID"
          defaultValue={typedReference}
          error={referenceError}
          aria-describedby="freight-ref-hint"
          autoComplete="off"
          wrapperClassName="sm:max-w-md"
        />
        <Button
          type="submit"
          size="md"
          className="sm:mt-7"
          leftIcon={<Search className="size-4" aria-hidden />}
        >
          Abrir
        </Button>
        <p id="freight-ref-hint" className="sr-only">
          {FREIGHT_REF_HINT}
        </p>
      </Form>

      {filter.userId && (
        <MutedText as="p">
          Só os fretes da conta{" "}
          <Link href={userHref(filter.userId)} className={freightStyles.link}>
            {filter.userId}
          </Link>{" "}
          (como cliente ou motorista).{" "}
          <Link href={freightsHref({ status: filter.status })} className={freightStyles.link}>
            Ver de todas as contas
          </Link>
        </MutedText>
      )}

      <LinkTabs
        label="Estado do frete"
        variant="underline"
        size="sm"
        activeTab={filter.status ?? "all"}
        tabs={[
          { id: "all", label: "Todos", href: freightsHref({ userId: filter.userId }) },
          ...FREIGHT_STATUSES.map((status) => ({
            id: status.id,
            label: status.label,
            href: freightsHref({ status: status.id, userId: filter.userId }),
          })),
        ]}
      />
    </div>
  );
}
