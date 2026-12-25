import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import { freightHref, freightStatusLabel } from "@/features/freights";
import { formatPoint, mapHref } from "@/lib/geo";
import { formatDateTime } from "@/lib/utils";
import type { Incident } from "../types";
import {
  incidentSeverityLabel,
  incidentSeverityVariant,
  incidentStatusLabel,
  incidentStatusVariant,
  incidentTypeLabel,
} from "../utils";
import { incidentStyles } from "./incidents.styles";

function IncidentDetails({ incident }: Readonly<{ incident: Incident }>) {
  const row = { hasBorder: true, labelWidth: "w-36" };
  const point = { lat: incident.latitude, lng: incident.longitude };
  return (
    <div className={incidentStyles.details}>
      <DetailRow label="Tipo" value={incidentTypeLabel(incident.type)} {...row} />
      <DetailRow label="Gravidade" value={incidentSeverityLabel(incident.severity)} {...row} />
      <DetailRow
        label="Frete"
        value={
          <Link href={freightHref(incident.freightId)} className={incidentStyles.link}>
            Ver o frete ({freightStatusLabel(incident.freightStatusAtOpening)} ao relatar)
          </Link>
        }
        {...row}
      />
      <DetailRow
        label="Local"
        value={
          <a href={mapHref(point)} target="_blank" rel="noreferrer" className={incidentStyles.link}>
            {formatPoint(point)}
          </a>
        }
        {...row}
      />
      <DetailRow
        label="Motorista"
        value={<span className="font-mono text-[11px]">{incident.driverId}</span>}
        {...row}
      />
      <DetailRow label="Relatado em" value={formatDateTime(incident.createdAt)} {...row} />
      {incident.resolvedAt && (
        <DetailRow label="Resolvido em" value={formatDateTime(incident.resolvedAt)} {...row} />
      )}
      {incident.resolutionSummary && (
        <DetailRow label="Resumo" value={incident.resolutionSummary} {...row} />
      )}
    </div>
  );
}

/** One incident, read only: the backend has no route yet to take it or close it (UC-ADM-16). */
export function IncidentDetailView({ incident }: Readonly<{ incident: Incident }>) {
  return (
    <div className={incidentStyles.grid}>
      <Card className={incidentStyles.card}>
        <section className={incidentStyles.section} aria-labelledby="incident-details-title">
          <div className="flex flex-wrap items-center gap-2">
            <SectionTitle id="incident-details-title">Incidente</SectionTitle>
            <Badge variant={incidentStatusVariant(incident.status)}>
              {incidentStatusLabel(incident.status)}
            </Badge>
            <Badge variant={incidentSeverityVariant(incident.severity)}>
              Gravidade {incidentSeverityLabel(incident.severity).toLowerCase()}
            </Badge>
            {incident.isEmergency && <Badge variant="error">Emergência</Badge>}
          </div>
          <IncidentDetails incident={incident} />
        </section>
      </Card>
      <Card className={incidentStyles.card}>
        <section className={incidentStyles.section} aria-labelledby="incident-report-title">
          <SectionTitle id="incident-report-title">O que o motorista relatou</SectionTitle>
          <p className={incidentStyles.description}>{incident.description}</p>
          {incident.photos.length > 0 ? (
            <div className={incidentStyles.photos}>
              {incident.photos.map((photo, index) => (
                <a
                  key={photo.id ?? photo.photoUrl}
                  href={photo.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={incidentStyles.link}
                >
                  Fotografia {index + 1}
                </a>
              ))}
            </div>
          ) : (
            <MutedText as="p">Sem fotografias.</MutedText>
          )}
          <MutedText as="p">
            Para falar com o motorista, usa o{" "}
            <Link href={ROUTES.support} className={incidentStyles.link}>
              suporte
            </Link>
            . Assumir e encerrar incidentes ainda não existe no backend.
          </MutedText>
        </section>
      </Card>
    </div>
  );
}
