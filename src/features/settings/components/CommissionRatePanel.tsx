import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DetailRow } from "@/components/ui/DetailRow";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { updateCommissionRate } from "../actions/update-commission-rate";
import type { CommissionRate, LoadResult } from "../types";
import { formatPercent, rateToPercent } from "../utils";
import { CommissionRateForm } from "./CommissionRateForm";
import { settingsStyles } from "./settings.styles";
import { LoadErrorState, SourceBadge } from "./SettingsStates";

export interface CommissionRatePanelProps {
  result: LoadResult<CommissionRate>;
}

/** The platform's share of each freight; the rest is the driver's (UC-CLI-12 RN07, UC-MOT-14). */
export function CommissionRatePanel({ result }: Readonly<CommissionRatePanelProps>) {
  if (result.status === "error") {
    return <LoadErrorState title="Não foi possível carregar a comissão" message={result.message} />;
  }

  const commission = result.value;
  const saved = commission.updatedAt !== null;

  return (
    <Card className={settingsStyles.card}>
      <div className={settingsStyles.cardHeader}>
        <BodyText as="h2" className="font-semibold">
          Comissão da plataforma
        </BodyText>
        <MutedText>
          Parte de cada frete que fica para a TOPRONTO; o resto é o ganho do motorista. Sem valor
          gravado, vale o PAYMENT_COMMISSION_RATE do .env ou 15 %.
        </MutedText>
      </div>
      <div>
        <DetailRow
          label="Em vigor"
          value={formatPercent(rateToPercent(commission.commissionRate))}
          hasBorder
        />
        <DetailRow
          label="Origem"
          value={
            // The backend does not say whether an unsaved rate came from the `.env` or the code
            saved ? <SourceBadge source="BACKOFFICE" /> : <Badge>Do .env ou por omissão</Badge>
          }
          hasBorder
        />
        {commission.updatedAt && (
          <DetailRow label="Gravada em" value={formatDateTime(commission.updatedAt)} />
        )}
      </div>
      <CommissionRateForm
        // Remounts with the saved value after each change
        key={commission.commissionRate}
        commission={commission}
        action={updateCommissionRate}
      />
      <MutedText as="p">
        O detalhe da cotação que a app do cliente mostra indica sempre 15 %: o backend ainda não
        passa a comissão gravada ao cálculo da cotação.
      </MutedText>
    </Card>
  );
}
