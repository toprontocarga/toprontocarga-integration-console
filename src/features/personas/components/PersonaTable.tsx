import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { MutedText } from "@/components/ui/Typography";
import { outboxHref } from "@/features/outbox";
import { DRIVER_STATUS_LABELS, userHref, WALLET_STATUS_LABELS } from "@/features/users";
import { formatPoint } from "@/lib/geo";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PERSONA_KIND_LABELS } from "../constants";
import type { Persona } from "../types";
import { personaName, personaSimulatorHref } from "../utils";
import { personaStyles } from "./personas.styles";

function DriverCell({ driver }: Readonly<{ driver: NonNullable<Persona["driver"]> }>) {
  return (
    <div className="flex flex-col">
      <span>{DRIVER_STATUS_LABELS[driver.status] ?? driver.status}</span>
      <MutedText>{driver.vehicleTypeCodes.join(", ") || "Sem veículo verificado"}</MutedText>
      <MutedText>{driver.position ? formatPoint(driver.position) : "Sem posição"}</MutedText>
    </div>
  );
}

/** The personas, each with the simulator where it plays and its messages. */
export function PersonaTable({ personas }: Readonly<{ personas: readonly Persona[] }>) {
  return (
    <div className={personaStyles.tableWrapper}>
      <table className={personaStyles.table}>
        <caption className="sr-only">Personas</caption>
        <thead>
          <tr>
            <th className={personaStyles.th}>Persona</th>
            <th className={personaStyles.th}>Contacto</th>
            <th className={personaStyles.th}>Carteira</th>
            <th className={personaStyles.th}>Motorista</th>
            <th className={personaStyles.th}>Criada</th>
            <th className={personaStyles.th}>Ações</th>
          </tr>
        </thead>
        <tbody>
          {personas.map((persona) => {
            const name = personaName(persona);
            const contact = persona.phone ?? persona.email;
            return (
              <tr key={persona.userId}>
                <td className={personaStyles.td}>
                  <div className="flex flex-col gap-1">
                    <Link href={userHref(persona.userId)} className={personaStyles.link}>
                      {name}
                    </Link>
                    <div>
                      <Badge variant={persona.kind === "DRIVER" ? "info" : "default"}>
                        {PERSONA_KIND_LABELS[persona.kind]}
                      </Badge>
                    </div>
                  </div>
                </td>
                <td className={personaStyles.td}>
                  <div className="flex flex-col">
                    <span className={personaStyles.mono}>{persona.phone ?? "—"}</span>
                    <MutedText className="break-all">{persona.email ?? "—"}</MutedText>
                  </div>
                </td>
                <td className={personaStyles.td}>
                  {persona.wallet ? (
                    <div className="flex flex-col">
                      <span>{formatCurrency(persona.wallet.balanceCents)}</span>
                      <MutedText>
                        {WALLET_STATUS_LABELS[persona.wallet.status] ?? persona.wallet.status}
                      </MutedText>
                    </div>
                  ) : (
                    <MutedText>Sem carteira</MutedText>
                  )}
                </td>
                <td className={personaStyles.td}>
                  {persona.driver ? (
                    <DriverCell driver={persona.driver} />
                  ) : (
                    <MutedText>—</MutedText>
                  )}
                </td>
                <td className={personaStyles.td}>{formatDateTime(persona.createdAt)}</td>
                <td className={personaStyles.td}>
                  <div className={personaStyles.actions}>
                    <ButtonLink
                      href={personaSimulatorHref(persona)}
                      size="sm"
                      rounded="md"
                      fullWidth={false}
                      aria-label={`Usar ${name} no simulador`}
                    >
                      Usar no simulador
                    </ButtonLink>
                    {contact && (
                      <ButtonLink
                        href={outboxHref({ to: contact })}
                        variant="outline"
                        size="sm"
                        rounded="md"
                        fullWidth={false}
                        aria-label={`Mensagens de ${name}`}
                      >
                        Mensagens
                      </ButtonLink>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
