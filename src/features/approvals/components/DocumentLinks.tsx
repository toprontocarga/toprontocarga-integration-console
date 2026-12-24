import { MutedText } from "@/components/ui/Typography";
import { approvalStyles } from "./approvals.styles";

export interface DocumentLink {
  label: string;
  url: string | null;
}

/** Opens the uploaded files in a new tab; values that are not web addresses are left out. */
export function DocumentLinks({ links }: Readonly<{ links: readonly DocumentLink[] }>) {
  const usable = links.filter(
    (link): link is { label: string; url: string } => !!link.url && /^https?:\/\//.test(link.url),
  );
  if (usable.length === 0) return <MutedText>Sem ficheiros para abrir.</MutedText>;
  return (
    <div className={approvalStyles.links}>
      {usable.map((link) => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={approvalStyles.link}
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}
