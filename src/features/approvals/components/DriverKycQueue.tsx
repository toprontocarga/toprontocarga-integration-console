import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/components/ui/Card";
import { BodyText, MutedText, SectionTitle } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import {
  fullName,
  latestVerification,
  UserIdentity,
  UserSearchForm,
  UserSearchNotice,
  VERIFICATION_STATUS_LABELS,
} from "@/features/users";
import { formatDateTime } from "@/lib/utils";
import { reviewDriverKyc } from "../actions/review-driver-kyc";
import { DRIVER_KYC_APPROVABLE_STATUS } from "../constants";
import type { DriverKycSearch } from "../queries/get-driver-kyc-candidates";
import type { DriverKycCandidate, FlaggedDriverDocument, QueueResult } from "../types";
import { approvalStyles } from "./approvals.styles";
import { DocumentLinks } from "./DocumentLinks";
import { QueueState } from "./QueueState";
import { ReviewDecision } from "./ReviewDecision";

const QUEUE = "driver-kyc";

function driverSearchHref(userId: string): string {
  return `${ROUTES.approvals}?${new URLSearchParams({ queue: QUEUE, q: userId }).toString()}`;
}

function CandidateCard({ candidate }: Readonly<{ candidate: DriverKycCandidate }>) {
  const { user, uniqueness } = candidate;
  const verification = latestVerification(user);
  const isDuplicate = uniqueness.status === "ok" && uniqueness.value.isDuplicate;
  const isVerified = user.driver?.isVerified ?? false;

  return (
    <Card className={approvalStyles.card}>
      <div className={approvalStyles.details}>
        <UserIdentity user={user} />
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isVerified ? "success" : "warning"}>
            {isVerified ? "Motorista verificado" : "Por verificar"}
          </Badge>
          {verification ? (
            <Badge variant="outline">
              {verification.documentTypeName}:{" "}
              {VERIFICATION_STATUS_LABELS[verification.status] ?? verification.status}
              {verification.hasSelfie ? " · com selfie" : " · sem selfie"}
            </Badge>
          ) : (
            <Badge variant="outline">Sem documentos submetidos</Badge>
          )}
          {isDuplicate && <Badge variant="error">BI repetido noutra conta</Badge>}
        </div>
        {verification?.manualReviewReason && (
          <MutedText>Revisão manual: {verification.manualReviewReason}</MutedText>
        )}
        {verification?.rejectionReason && (
          <MutedText>Última recusa: {verification.rejectionReason}</MutedText>
        )}
        {uniqueness.status === "error" && (
          <MutedText className="text-error">
            Verificação do BI indisponível: {uniqueness.message}
          </MutedText>
        )}
        {!isVerified && !isDuplicate && verification?.status !== DRIVER_KYC_APPROVABLE_STATUS && (
          <MutedText>
            A aprovação exige a verificação facial aprovada e a selfie; se faltar algo, o backend
            diz o quê.
          </MutedText>
        )}
      </div>
      <div className={approvalStyles.decision}>
        {isVerified ? (
          <MutedText>Nada a decidir: o motorista já está verificado.</MutedText>
        ) : (
          <ReviewDecision
            action={reviewDriverKyc.bind(null, user.id)}
            subject={`KYC de ${fullName(user)}`}
            approveDecision={isDuplicate ? "APPROVE_DUPLICATE" : "APPROVE"}
            approveNote={
              isDuplicate
                ? {
                    name: "justification",
                    label: "Justificação (BI repetido)",
                    placeholder: "Porque é que este BI pode ser aprovado noutra conta.",
                  }
                : undefined
            }
            reasonMinLength={1}
          />
        )}
      </div>
    </Card>
  );
}

function FlaggedDocuments({ result }: Readonly<{ result: QueueResult<FlaggedDriverDocument> }>) {
  return (
    <QueueState result={result} emptyMessage="Nenhum documento de motorista sinalizado.">
      {(items) => (
        <ul className={approvalStyles.list}>
          {items.map((document) => (
            <li key={document.id}>
              <Card className={approvalStyles.card}>
                <div className={approvalStyles.details}>
                  <div className="flex flex-wrap items-center gap-2">
                    <BodyText className="font-semibold">
                      {document.documentNumber ?? "Documento sem número"}
                    </BodyText>
                    <Badge variant="outline">
                      {VERIFICATION_STATUS_LABELS[document.status] ?? document.status}
                    </Badge>
                  </div>
                  {document.manualReviewReason && (
                    <MutedText>{document.manualReviewReason}</MutedText>
                  )}
                  <MutedText>Submetido a {formatDateTime(document.createdAt)}</MutedText>
                  <MutedText className="font-mono text-[11px] break-all">
                    {document.userId}
                  </MutedText>
                  <DocumentLinks
                    links={[
                      { label: "Frente", url: document.frontPhotoUrl },
                      { label: "Verso", url: document.backPhotoUrl },
                      { label: "Selfie", url: document.selfieUrl },
                    ]}
                  />
                </div>
                <div className={approvalStyles.decision}>
                  <ButtonLink
                    href={driverSearchHref(document.userId)}
                    variant="outline"
                    size="sm"
                    rounded="md"
                  >
                    Abrir o motorista
                  </ButtonLink>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </QueueState>
  );
}

export interface DriverKycQueueProps {
  flagged: QueueResult<FlaggedDriverDocument>;
  driverSearch: DriverKycSearch;
}

/**
 * Driver KYC. The backend has no list of drivers awaiting approval, so the team searches for its
 * own driver; documents flagged for manual review (duplicate ID card) are listed below.
 */
export function DriverKycQueue({ flagged, driverSearch }: Readonly<DriverKycQueueProps>) {
  const { search, candidates } = driverSearch;
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4" aria-labelledby="driver-search-title">
        <SectionTitle id="driver-search-title">Procurar motorista</SectionTitle>
        <UserSearchForm
          action={ROUTES.approvals}
          keep={{ queue: QUEUE }}
          defaultValue={search.status === "idle" ? undefined : search.term}
          label="Telefone, email ou ID do motorista"
        />
        <UserSearchNotice
          result={search}
          idleMessage="Procura o motorista de teste para ver o estado do KYC e decidir."
          emptyMessage="A pesquisa não encontrou nenhum motorista."
          usableCount={candidates.length}
        />
        {candidates.length > 0 && (
          <ul className={approvalStyles.list}>
            {candidates.map((candidate) => (
              <li key={candidate.user.id}>
                <CandidateCard candidate={candidate} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="flagged-title">
        <SectionTitle id="flagged-title">Documentos sinalizados para revisão manual</SectionTitle>
        <FlaggedDocuments result={flagged} />
      </section>
    </div>
  );
}
