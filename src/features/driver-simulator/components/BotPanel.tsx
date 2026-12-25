import { ActionButton } from "@/components/ui/ActionButton";
import { Badge } from "@/components/ui/Badge";
import { MutedText } from "@/components/ui/Typography";
import { formatTime } from "@/lib/utils";
import { startBot, stopBot } from "../actions/bot";
import { BOT_PHASE_LABELS, BOT_STATUS_LABELS } from "../constants";
import type { BotListResult, BotSimulation } from "../types";
import { botStatusVariant } from "../utils";
import { BotStartForm } from "./BotStartForm";
import { driverSimStyles } from "./driver-simulator.styles";

function BotRun({ simulation }: Readonly<{ simulation: BotSimulation }>) {
  const recent = simulation.events.slice(-4);
  return (
    <li className="border-border flex flex-col gap-2 rounded-xl border px-3 py-2">
      <div className={driverSimStyles.header}>
        <div className={driverSimStyles.row}>
          <Badge variant={botStatusVariant(simulation.status)}>
            {BOT_STATUS_LABELS[simulation.status] ?? simulation.status}
          </Badge>
          <span className="text-xs">{BOT_PHASE_LABELS[simulation.phase] ?? simulation.phase}</span>
          {simulation.freight && (
            <span className={driverSimStyles.mono}>{simulation.freight.trackingCode}</span>
          )}
        </div>
        {simulation.status === "RUNNING" && (
          <ActionButton
            action={stopBot.bind(null, simulation.id)}
            variant="danger"
            size="sm"
            rounded="md"
            fullWidth={false}
          >
            Parar o bot
          </ActionButton>
        )}
      </div>
      {simulation.error && (
        <MutedText as="p" className="text-error">
          {simulation.error.message}
        </MutedText>
      )}
      {recent.length > 0 && (
        <ol className={driverSimStyles.events} aria-label="Últimos passos do bot">
          {recent.map((event) => (
            <li key={`${event.at}-${event.phase}`}>
              <time dateTime={event.at}>{formatTime(event.at)}</time> · {event.message}
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

export interface BotPanelProps {
  personaId: string;
  result: BotListResult;
}

/** The backend's bot for this persona (dev tools PR4): start, follow and stop. */
export function BotPanel({ personaId, result }: Readonly<BotPanelProps>) {
  const runs =
    result.status === "ok"
      ? result.simulations.filter((item) => item.driverUserId === personaId)
      : [];
  const running = runs.some((item) => item.status === "RUNNING");

  return (
    <div className="flex flex-col gap-3">
      <MutedText as="p">
        Em alternativa aos botões acima, o bot do backend conduz a persona do princípio ao fim, com
        GPS ao longo do caminho, mesmo com a consola fechada. Usa um ou outro.
      </MutedText>
      {!running && <BotStartForm action={startBot.bind(null, personaId)} />}
      {result.status === "error" ? (
        <MutedText as="p" role="alert" className="text-error">
          Não foi possível ler as simulações do bot: {result.message}
        </MutedText>
      ) : runs.length === 0 ? (
        <MutedText as="p">Esta persona ainda não foi conduzida pelo bot.</MutedText>
      ) : (
        <ul className={driverSimStyles.list} aria-label="Simulações do bot">
          {runs.map((simulation) => (
            <BotRun key={simulation.id} simulation={simulation} />
          ))}
        </ul>
      )}
    </div>
  );
}
