import { History } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionTitle } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import type { LoadResult, WalletLimitVersion } from "../types";
import { describeLimitChanges } from "../utils";
import { settingsStyles } from "./settings.styles";
import { LoadErrorState } from "./SettingsStates";

export interface WalletLimitsHistoryProps {
  /** Newest first, as the backend sends it (up to 50 versions). */
  result: LoadResult<WalletLimitVersion[]>;
}

function changesOf(version: WalletLimitVersion, older: WalletLimitVersion | undefined): string[] {
  if (older) return describeLimitChanges(version.limits, older.limits);
  return version.version === 1
    ? ["Primeira versão gravada: até aqui valiam os valores iniciais do código."]
    : ["Versões anteriores fora da lista."];
}

/** UC-ADM-23 step 4: who saved which version, when, and what it changed. */
export function WalletLimitsHistory({ result }: Readonly<WalletLimitsHistoryProps>) {
  if (result.status === "error") {
    return (
      <LoadErrorState title="Não foi possível carregar o histórico" message={result.message} />
    );
  }
  if (result.value.length === 0) {
    return (
      <EmptyState
        icon={<History className="size-6" aria-hidden />}
        title="Nenhuma versão gravada"
        description="Valem os valores iniciais do código."
      />
    );
  }

  const versions = result.value;
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>Histórico</SectionTitle>
      <div className={settingsStyles.tableWrapper}>
        <table className={settingsStyles.table}>
          <caption className="sr-only">Versões gravadas</caption>
          <thead>
            <tr>
              <th scope="col" className={settingsStyles.th}>
                Versão
              </th>
              <th scope="col" className={settingsStyles.th}>
                Gravada em
              </th>
              <th scope="col" className={settingsStyles.th}>
                Admin
              </th>
              <th scope="col" className={settingsStyles.th}>
                O que mudou
              </th>
            </tr>
          </thead>
          <tbody>
            {versions.map((version, index) => {
              const changes = changesOf(version, versions[index + 1]);
              return (
                <tr key={version.version}>
                  <td className={settingsStyles.td}>{version.version}</td>
                  <td className={settingsStyles.td}>
                    {version.createdAt ? formatDateTime(version.createdAt) : "—"}
                  </td>
                  <td className={settingsStyles.td}>
                    <code className={settingsStyles.mono} title={version.createdByAdminId ?? ""}>
                      {version.createdByAdminId?.slice(0, 8) ?? "—"}
                    </code>
                  </td>
                  <td className={settingsStyles.td}>
                    {changes.length === 0 ? (
                      "Sem alterações de valores."
                    ) : (
                      <ul className="flex flex-col gap-0.5">
                        {changes.map((change) => (
                          <li key={change}>{change}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
