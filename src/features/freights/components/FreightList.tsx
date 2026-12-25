import { CircleAlert, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { FreightListResult } from "../types";
import { FreightTable } from "./FreightTable";

export interface FreightListProps {
  result: FreightListResult;
  /** Shown when there is no freight, e.g. "Esta conta ainda não tem fretes." */
  emptyMessage: string;
}

/** A list of freights with its error and empty states. */
export function FreightList({ result, emptyMessage }: Readonly<FreightListProps>) {
  if (result.status !== "ok") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title={
          result.status === "invalid" ? "Filtro inválido" : "Não foi possível carregar os fretes"
        }
        description={result.message}
      />
    );
  }
  if (result.freights.length === 0) {
    return (
      <EmptyState
        icon={<PackageSearch className="size-6" aria-hidden="true" />}
        title="Sem fretes"
        description={emptyMessage}
      />
    );
  }
  return <FreightTable freights={result.freights} />;
}
