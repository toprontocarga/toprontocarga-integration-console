import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { MutedText } from "@/components/ui/Typography";
import { userHref } from "@/features/users";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { FreightSummary } from "../types";
import { freightHref } from "../utils";
import { FreightStatusBadge } from "./FreightStatusBadge";
import { freightStyles } from "./freights.styles";

function Party({
  party,
}: Readonly<{ party: { userId: string; name: string; phone: string | null } }>) {
  return (
    <div className="flex flex-col">
      <Link href={userHref(party.userId)} className={freightStyles.link}>
        {party.name}
      </Link>
      {party.phone && <MutedText>{party.phone}</MutedText>}
    </div>
  );
}

/** Freights, most recently updated first, each linking to its page and to its parties. */
export function FreightTable({ freights }: Readonly<{ freights: readonly FreightSummary[] }>) {
  return (
    <div className={freightStyles.tableWrapper}>
      <table className={freightStyles.table}>
        <caption className="sr-only">Fretes</caption>
        <thead>
          <tr>
            <th className={freightStyles.th}>Código</th>
            <th className={freightStyles.th}>Estado</th>
            <th className={freightStyles.th}>Percurso</th>
            <th className={freightStyles.th}>Cliente</th>
            <th className={freightStyles.th}>Motorista</th>
            <th className={freightStyles.th}>Preço</th>
            <th className={freightStyles.th}>Atualizado</th>
          </tr>
        </thead>
        <tbody>
          {freights.map((freight) => (
            <tr key={freight.id}>
              <td className={freightStyles.td}>
                <Link
                  href={freightHref(freight.trackingCode)}
                  className={`${freightStyles.link} ${freightStyles.mono}`}
                >
                  {freight.trackingCode}
                </Link>
              </td>
              <td className={freightStyles.td}>
                <div className="flex flex-wrap gap-1">
                  <FreightStatusBadge status={freight.status} />
                  {freight.hasOpenDispute && <Badge variant="error">Disputa</Badge>}
                  {freight.hasOpenIncident && <Badge variant="warning">Incidente</Badge>}
                </div>
              </td>
              <td className={freightStyles.td}>
                <div className="flex flex-col">
                  <span>{freight.origin}</span>
                  <MutedText>→ {freight.destination}</MutedText>
                </div>
              </td>
              <td className={freightStyles.td}>
                <Party party={freight.sender} />
              </td>
              <td className={freightStyles.td}>
                {freight.driver ? <Party party={freight.driver} /> : <MutedText>—</MutedText>}
              </td>
              <td className={freightStyles.td}>{formatCurrency(freight.priceCents)}</td>
              <td className={freightStyles.td}>{formatDateTime(freight.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
