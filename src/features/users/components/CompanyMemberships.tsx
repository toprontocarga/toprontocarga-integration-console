import { Card } from "@/components/ui/Card";
import { BodyText, MutedText } from "@/components/ui/Typography";
import {
  COMPANY_DOCUMENT_STATUS_LABELS,
  COMPANY_MEMBER_STATUS_LABELS,
  COMPANY_PERMISSION_LABELS,
} from "../constants";
import type { DevUserCompany } from "../types";

/** Companies the member belongs to, with the documents each submitted. */
export function CompanyMemberships({
  companies,
}: Readonly<{ companies: readonly DevUserCompany[] }>) {
  return (
    <ul className="flex flex-col gap-3" aria-label="Empresas">
      {companies.map((company) => (
        <li key={company.companyId}>
          <Card variant="muted" className="flex flex-col gap-1 p-4">
            <BodyText className="font-semibold">{company.name}</BodyText>
            <MutedText>
              NIF {company.nif} ·{" "}
              {COMPANY_PERMISSION_LABELS[company.permissionLevel] ?? company.permissionLevel} ·{" "}
              {COMPANY_MEMBER_STATUS_LABELS[company.memberStatus] ?? company.memberStatus}
            </MutedText>
            <MutedText>
              Documentos:{" "}
              {company.documents.length === 0
                ? "nenhum"
                : company.documents
                    .map(
                      (doc) =>
                        `${doc.documentTypeCode} (${(COMPANY_DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status).toLowerCase()})`,
                    )
                    .join(", ")}
            </MutedText>
          </Card>
        </li>
      ))}
    </ul>
  );
}
