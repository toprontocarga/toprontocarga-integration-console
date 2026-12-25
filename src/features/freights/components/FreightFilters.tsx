import Form from "next/form";
import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { MutedText } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import { userHref } from "@/features/users";
import { FREIGHT_STATUSES } from "../constants";
import type { FreightFilter } from "../types";
import { FREIGHT_REF_HINT, freightsHref } from "../utils";
import { freightStyles } from "./freights.styles";

const STATUS_OPTIONS = FREIGHT_STATUSES.map((status) => ({
  value: status.id,
  label: status.label,
}));

export interface FreightFiltersProps {
  filter: FreightFilter;
  /** Reference typed in the box, kept when it was refused. */
  typedReference?: string;
  /** Why the typed reference was refused. */
  referenceError?: string;
}

/**
 * Open a freight by its code, and filter the list by status. Both are GET forms, so everything
 * lives in the URL: the page renders on the server and the link can be shared.
 */
export function FreightFilters({
  filter,
  typedReference,
  referenceError,
}: Readonly<FreightFiltersProps>) {
  return (
    <div className={freightStyles.filters}>
      <div className={freightStyles.toolbar}>
        <Form action={ROUTES.freights} className={freightStyles.toolbarForm}>
          <Input
            name="ref"
            type="search"
            label="Abrir frete"
            placeholder="TP-20261224-AB12CD ou ID"
            defaultValue={typedReference}
            error={referenceError}
            aria-describedby="freight-ref-hint"
            autoComplete="off"
            wrapperClassName="sm:w-80"
          />
          <Button
            fullWidth={false}
            type="submit"
            size="md"
            className="sm:mt-5.5"
            leftIcon={<Search className="size-4" aria-hidden />}
          >
            Abrir
          </Button>
          <p id="freight-ref-hint" className="sr-only">
            {FREIGHT_REF_HINT}
          </p>
        </Form>

        <Form
          action={ROUTES.freights}
          className={freightStyles.toolbarForm}
          aria-label="Filtrar por estado"
        >
          {filter.userId && <input type="hidden" name="userId" value={filter.userId} />}
          <Select
            // Remounts on navigation, so the box shows the status of the page it is on
            key={filter.status ?? "all"}
            name="status"
            label="Estado"
            placeholder="Todos"
            options={STATUS_OPTIONS}
            defaultValue={filter.status ?? ""}
            wrapperClassName="sm:w-64"
          />
          <Button
            fullWidth={false}
            type="submit"
            size="md"
            variant="outline"
            className="sm:mt-5.5"
            leftIcon={<Filter className="size-4" aria-hidden />}
          >
            Filtrar
          </Button>
        </Form>
      </div>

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
    </div>
  );
}
