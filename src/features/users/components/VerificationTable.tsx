import { MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { VERIFICATION_STATUS_LABELS } from "../constants";
import type { DevUserVerification } from "../types";
import { verificationNote } from "../utils";
import { userStyles } from "./users.styles";

/** Identity verifications of the account, newest first (the backend returns the last ones). */
export function VerificationTable({
  verifications,
}: Readonly<{ verifications: readonly DevUserVerification[] }>) {
  if (verifications.length === 0) return <MutedText>Nenhum documento submetido.</MutedText>;
  return (
    <div className={userStyles.tableWrapper}>
      <table className={userStyles.table}>
        <caption className="sr-only">Verificações de identidade</caption>
        <thead>
          <tr>
            <th className={userStyles.th}>Documento</th>
            <th className={userStyles.th}>Estado</th>
            <th className={userStyles.th}>Selfie</th>
            <th className={userStyles.th}>Nota</th>
            <th className={userStyles.th}>Validade</th>
            <th className={userStyles.th}>Submetido</th>
          </tr>
        </thead>
        <tbody>
          {verifications.map((verification) => (
            <tr key={verification.id}>
              <td className={userStyles.td}>{verification.documentTypeName}</td>
              <td className={userStyles.td}>
                {VERIFICATION_STATUS_LABELS[verification.status] ?? verification.status}
              </td>
              <td className={userStyles.td}>{verification.hasSelfie ? "Sim" : "Não"}</td>
              <td className={userStyles.td}>{verificationNote(verification)}</td>
              <td className={userStyles.td}>
                {verification.expirationDate ? formatDateTime(verification.expirationDate) : "—"}
              </td>
              <td className={userStyles.td}>{formatDateTime(verification.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
