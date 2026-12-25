import { MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import type { FreightStatusEntry } from "../types";
import { freightStatusLabel } from "../utils";
import { freightStyles } from "./freights.styles";

/** Every status change of the freight, oldest first, with the note and place the app sent. */
export function StatusTimeline({ entries }: Readonly<{ entries: readonly FreightStatusEntry[] }>) {
  if (entries.length === 0) return <MutedText>Sem histórico de estados.</MutedText>;
  return (
    <ol className={freightStyles.timeline} aria-label="Histórico de estados">
      {entries.map((entry, index) => (
        <li
          key={`${entry.status}-${entry.createdAt}-${index}`}
          className={freightStyles.timelineItem}
        >
          <span className={freightStyles.timelineDot} aria-hidden="true" />
          <span className="text-text-base text-xs font-semibold">
            {freightStatusLabel(entry.status)}
          </span>
          <MutedText>
            <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
            {entry.locationLabel ? ` · ${entry.locationLabel}` : ""}
          </MutedText>
          {entry.note && <MutedText>{entry.note}</MutedText>}
        </li>
      ))}
    </ol>
  );
}
