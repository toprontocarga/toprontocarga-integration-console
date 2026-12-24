import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { reviewCompany } from "../actions/review-company";
import type { PendingCompany, QueueResult } from "../types";
import { approvalStyles } from "./approvals.styles";
import { DocumentLinks } from "./DocumentLinks";
import { QueueState } from "./QueueState";
import { ReviewDecision } from "./ReviewDecision";

/** Companies with documents waiting for a decision (business portal sign-up). */
export function CompanyQueue({ result }: Readonly<{ result: QueueResult<PendingCompany> }>) {
  return (
    <QueueState result={result} emptyMessage="Nenhuma empresa à espera de aprovação.">
      {(items) => (
        <ul className={approvalStyles.list}>
          {items.map(({ company, members, documents }) => {
            const pending = documents.filter((document) => document.status === "PENDING").length;
            return (
              <li key={company.id}>
                <Card className={approvalStyles.card}>
                  <div className={approvalStyles.details}>
                    <div className="flex flex-wrap items-center gap-2">
                      <BodyText className="font-semibold">{company.name}</BodyText>
                      <Badge variant="warning">
                        {pending} {pending === 1 ? "documento pendente" : "documentos pendentes"}
                      </Badge>
                    </div>
                    <div className={approvalStyles.meta}>
                      <MutedText>NIF {company.nif}</MutedText>
                      {company.businessType && <MutedText>{company.businessType}</MutedText>}
                      {company.location && <MutedText>{company.location}</MutedText>}
                      <MutedText>
                        {members.length} {members.length === 1 ? "membro" : "membros"}
                      </MutedText>
                      <MutedText>Registada a {formatDateTime(company.createdAt)}</MutedText>
                    </div>
                    <DocumentLinks
                      links={documents.map((document, index) => ({
                        label: `Documento ${index + 1}`,
                        url: document.fileUrl,
                      }))}
                    />
                  </div>
                  <div className={approvalStyles.decision}>
                    <ReviewDecision
                      action={reviewCompany.bind(null, company.id)}
                      subject={`empresa ${company.name}`}
                      reasonMinLength={1}
                    />
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </QueueState>
  );
}
