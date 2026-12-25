import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { BodyText } from "@/components/ui/Typography";
import { catalogStyles } from "./catalog.styles";
import { CatalogCode } from "./CatalogStates";

export interface CatalogItemCardProps {
  title: string;
  /** The item's code, next to the title (left out when the title is the code). */
  code?: string;
  badges?: ReactNode;
  /** Short facts in one line, e.g. "Até 30 000 kg". */
  facts?: readonly string[];
  /** Activate, deactivate. */
  actions?: ReactNode;
  /** Forms that open on demand (edit, tariff, compatible vehicles). */
  children?: ReactNode;
}

/** One item of a catalog: what it is, its state and what can be done with it. */
export function CatalogItemCard({
  title,
  code,
  badges,
  facts = [],
  actions,
  children,
}: Readonly<CatalogItemCardProps>) {
  return (
    <Card role="article" className={catalogStyles.card} aria-label={title}>
      <div className={catalogStyles.cardHeader}>
        <div className={catalogStyles.cardTitle}>
          <div className={catalogStyles.titleRow}>
            <BodyText as="h3" className="font-semibold">
              {title}
            </BodyText>
            {code ? <CatalogCode>{code}</CatalogCode> : null}
          </div>
          {badges ? <div className={catalogStyles.badges}>{badges}</div> : null}
          {facts.length > 0 ? (
            <ul className={catalogStyles.facts}>
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          ) : null}
        </div>
        {actions ? <div className={catalogStyles.actions}>{actions}</div> : null}
      </div>
      {children}
    </Card>
  );
}

/** A form that opens on demand, without client state. */
export function CatalogDisclosure({
  summary,
  children,
}: Readonly<{ summary: string; children: ReactNode }>) {
  return (
    <details className={catalogStyles.disclosure}>
      <summary className={catalogStyles.disclosureSummary}>{summary}</summary>
      <div className={catalogStyles.disclosureBody}>{children}</div>
    </details>
  );
}
