import { Card } from "@/components/ui/Card";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { reviewCustomerKyc } from "../actions/review-customer-kyc";
import type { PendingCustomerKyc, QueueResult } from "../types";
import { approvalStyles } from "./approvals.styles";
import { DocumentLinks } from "./DocumentLinks";
import { QueueState } from "./QueueState";
import { ReviewDecision } from "./ReviewDecision";

/** Customers whose ID and selfie wait for a manual decision (UC-CLI-20 4b). */
export function CustomerKycQueue({
  result,
}: Readonly<{ result: QueueResult<PendingCustomerKyc> }>) {
  return (
    <QueueState result={result} emptyMessage="Nenhum KYC de cliente à espera de revisão.">
      {(items) => (
        <ul className={approvalStyles.list}>
          {items.map((item) => (
            <li key={item.verificationId}>
              <Card className={approvalStyles.card}>
                <div className={approvalStyles.details}>
                  <BodyText className="font-semibold">{item.customerName}</BodyText>
                  <div className={approvalStyles.meta}>
                    <MutedText>
                      {item.documentTypeCode}
                      {item.documentNumber ? ` · ${item.documentNumber}` : ""}
                    </MutedText>
                    <MutedText>Submetido a {formatDateTime(item.submittedAt)}</MutedText>
                  </div>
                  <MutedText className="font-mono text-[11px] break-all">{item.userId}</MutedText>
                  <DocumentLinks
                    links={[
                      { label: "Frente do documento", url: item.frontPhotoUrl },
                      { label: "Verso do documento", url: item.backPhotoUrl },
                      { label: "Selfie", url: item.selfieUrl },
                    ]}
                  />
                </div>
                <div className={approvalStyles.decision}>
                  <ReviewDecision
                    action={reviewCustomerKyc.bind(null, item.userId)}
                    subject={`KYC de ${item.customerName}`}
                    reasonMinLength={5}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </QueueState>
  );
}
