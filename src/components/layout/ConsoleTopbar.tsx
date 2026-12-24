import Image from "next/image";
import { EnvironmentBadge } from "./EnvironmentBadge";

export interface ConsoleTopbarProps {
  environmentLabel: string;
  /** Live status shown before the environment badge (e.g. the API health). */
  status?: React.ReactNode;
}

/** Top bar: logo on small screens (no sidebar there), live status and environment badge. */
export function ConsoleTopbar({ environmentLabel, status }: Readonly<ConsoleTopbarProps>) {
  return (
    <header className="border-border bg-surface flex h-15 shrink-0 items-center justify-between gap-3 border-b px-4 md:justify-end md:px-8">
      <Image
        src="/img/topronto.png"
        alt="ToPronto Carga"
        width={90}
        height={36}
        className="h-auto w-22.5 object-contain md:hidden"
      />
      <div className="flex items-center gap-2">
        {status}
        <EnvironmentBadge label={environmentLabel} />
      </div>
    </header>
  );
}
