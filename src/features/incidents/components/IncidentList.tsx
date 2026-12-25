import Link from "next/link";
import { CircleAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import { freightHref } from "@/features/freights";
import { formatDateTime } from "@/lib/utils";
import type { Incident, IncidentListResult } from "../types";
import {
  incidentHref,
  incidentSeverityLabel,
  incidentSeverityVariant,
  incidentStatusLabel,
  incidentStatusVariant,
  incidentTypeLabel,
} from "../utils";
import { incidentStyles } from "./incidents.styles";

function IncidentRow({ incident }: Readonly<{ incident: Incident }>) {
  return (
    <tr>
      <td className={incidentStyles.td}>
        <Link
          href={incidentHref(incident.id)}
          className={`${incidentStyles.link} ${incidentStyles.mono}`}
        >
          {incident.code}
        </Link>
      </td>
      <td className={incidentStyles.td}>
        <div className={incidentStyles.badges}>
          <Badge variant={incidentStatusVariant(incident.status)}>
            {incidentStatusLabel(incident.status)}
          </Badge>
          {incident.isEmergency && <Badge variant="error">Emergência</Badge>}
        </div>
      </td>
      <td className={incidentStyles.td}>{incidentTypeLabel(incident.type)}</td>
      <td className={incidentStyles.td}>
        <Badge variant={incidentSeverityVariant(incident.severity)}>
          {incidentSeverityLabel(incident.severity)}
        </Badge>
      </td>
      <td className={incidentStyles.td}>
        <Link href={freightHref(incident.freightId)} className={incidentStyles.link}>
          Ver frete
        </Link>
      </td>
      <td className={incidentStyles.td}>{formatDateTime(incident.createdAt)}</td>
    </tr>
  );
}

/** Incidents the drivers reported, as the backend lists them. */
export function IncidentList({ result }: Readonly<{ result: IncidentListResult }>) {
  if (result.status !== "ok") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title={
          result.status === "invalid"
            ? "Filtro inválido"
            : "Não foi possível carregar os incidentes"
        }
        description={result.message}
      />
    );
  }
  if (result.incidents.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="size-6" aria-hidden="true" />}
        title="Sem incidentes"
        description="Nenhum incidente com estes filtros. Os que os motoristas relatarem aparecem aqui."
      />
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <MutedText as="p">
        {result.incidents.length} {result.incidents.length === 1 ? "incidente" : "incidentes"}.
      </MutedText>
      <div className={incidentStyles.tableWrapper}>
        <table className={incidentStyles.table}>
          <caption className="sr-only">Incidentes</caption>
          <thead>
            <tr>
              <th className={incidentStyles.th}>Incidente</th>
              <th className={incidentStyles.th}>Estado</th>
              <th className={incidentStyles.th}>Tipo</th>
              <th className={incidentStyles.th}>Gravidade</th>
              <th className={incidentStyles.th}>Frete</th>
              <th className={incidentStyles.th}>Relatado em</th>
            </tr>
          </thead>
          <tbody>
            {result.incidents.map((incident) => (
              <IncidentRow key={incident.id} incident={incident} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
