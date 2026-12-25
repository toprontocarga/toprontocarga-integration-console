"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { MutedText } from "@/components/ui/Typography";
import { distanceMeters, formatPoint, type GeoPoint } from "@/lib/geo";
import { DEFAULT_LEG_SECONDS, LEG_DURATION_OPTIONS } from "../constants";
import { useGpsReplay } from "../hooks/useGpsReplay";
import { driverSimStyles } from "./driver-simulator.styles";

export interface GpsReplayPanelProps {
  personaId: string;
  from: GeoPoint;
  to: GeoPoint;
  /** "até à recolha" or "até à entrega". */
  legLabel: string;
}

/**
 * Plays the GPS of a leg from this tab, in a straight line, at the chosen speed. The app of the
 * customer sees the driver move; when the last point is accepted the page reads the freight again.
 */
export function GpsReplayPanel({ personaId, from, to, legLabel }: Readonly<GpsReplayPanelProps>) {
  const router = useRouter();
  const [seconds, setSeconds] = useState(DEFAULT_LEG_SECONDS);
  const replay = useGpsReplay({
    personaId,
    from,
    to,
    seconds,
    onArrive: () => {
      toast.success(`Trajeto ${legLabel} concluído.`);
      router.refresh();
    },
  });
  const kilometres = (distanceMeters(from, to) / 1000).toLocaleString("pt-AO", {
    maximumFractionDigits: 1,
  });

  return (
    <section className="flex flex-col gap-2" aria-label={`GPS ${legLabel}`}>
      <MutedText as="p">
        Trajeto {legLabel}: {kilometres} km em linha reta, um ponto a cada 3 s enquanto este
        separador estiver aberto.
      </MutedText>
      <div className={driverSimStyles.formRow}>
        <Select
          label="Duração do trajeto"
          options={LEG_DURATION_OPTIONS}
          value={String(seconds)}
          onChange={(event) => setSeconds(Number(event.target.value))}
          disabled={replay.phase === "running" || replay.phase === "paused"}
          wrapperClassName="sm:max-w-xs"
        />
        {replay.phase === "running" ? (
          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth={false}
            onClick={replay.pause}
            leftIcon={<Pause className="size-4" aria-hidden="true" />}
          >
            Pausar
          </Button>
        ) : replay.phase === "paused" || replay.phase === "error" ? (
          <Button
            type="button"
            size="md"
            fullWidth={false}
            onClick={replay.resume}
            leftIcon={<Play className="size-4" aria-hidden="true" />}
          >
            Retomar
          </Button>
        ) : (
          <Button
            type="button"
            size="md"
            fullWidth={false}
            onClick={replay.start}
            disabled={replay.phase === "done"}
            leftIcon={<Play className="size-4" aria-hidden="true" />}
          >
            Conduzir {legLabel}
          </Button>
        )}
      </div>
      <MutedText as="p" aria-live="polite">
        {replay.phase === "idle"
          ? `${replay.total} pontos de GPS por enviar.`
          : `Ponto ${replay.sent} de ${replay.total} · ${formatPoint(replay.position)}`}
      </MutedText>
      {replay.error && (
        <MutedText as="p" role="alert" className="text-error">
          GPS parado: {replay.error}
        </MutedText>
      )}
    </section>
  );
}
