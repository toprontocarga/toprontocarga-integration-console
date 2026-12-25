import { Card } from "@/components/ui/Card";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { formatCurrency } from "@/lib/utils";
import type { ServiceLevel } from "../types";
import { catalogStyles } from "./catalog.styles";
import { CatalogCode, LoadErrorState } from "./CatalogStates";

/** The service levels the customer app shows, with the urgency fee the quote adds; read-only. */
export function ServiceLevelsSection({ result }: Readonly<{ result: LoadResult<ServiceLevel[]> }>) {
  if (result.status === "error") {
    return (
      <LoadErrorState
        title="Não foi possível carregar os níveis de serviço"
        message={result.message}
      />
    );
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Fixos no código do backend: não há rota de admin para os alterar. São os que a app do
          cliente recebe de GET customer/pricing/catalog; a cotação soma a taxa de urgência do nível
          escolhido.
        </MutedText>
      </Card>
      <div className={catalogStyles.tableWrapper}>
        <table className={catalogStyles.table}>
          <caption className="sr-only">Níveis de serviço</caption>
          <thead>
            <tr>
              {["Código", "Nome", "Taxa de urgência"].map((column) => (
                <th key={column} scope="col" className={catalogStyles.th}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.value.map((level) => (
              <tr key={level.code}>
                <td className={catalogStyles.td}>
                  <CatalogCode>{level.code}</CatalogCode>
                </td>
                <td className={catalogStyles.td}>{level.name}</td>
                <td className={catalogStyles.td}>
                  {
                    // An older backend sends no fee
                    level.urgencyFeeCents === null
                      ? "Não indicada"
                      : formatCurrency(level.urgencyFeeCents)
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
