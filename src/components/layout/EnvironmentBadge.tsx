import { cn } from "@/lib/utils";

export interface EnvironmentBadgeProps {
  /** Short name of the environment, e.g. "HML". */
  label: string;
  className?: string;
}

/** Reminds everyone which backend the console acts on. Never production. */
export function EnvironmentBadge({ label, className }: Readonly<EnvironmentBadgeProps>) {
  return (
    <span
      title={`Ambiente: ${label}`}
      className={cn(
        "inline-flex h-8 items-center rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-bold tracking-wider text-amber-800 uppercase",
        className,
      )}
    >
      <span className="sr-only">Ambiente: </span>
      {label}
    </span>
  );
}
