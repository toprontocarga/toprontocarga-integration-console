import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combina valores de classe CSS condicionais numa única string normalizada,
 * resolvendo conflitos de classes Tailwind via `tailwind-merge`.
 *
 * @example
 * cn('px-2 py-1', isActive && 'bg-primary', { 'text-sm': size === 'sm' })
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Hora no fuso de Luanda (WAT, UTC+1), com segundos: "14:05:09".
 *
 * @remarks Datas viajam sempre em UTC (ISO 8601); a conversão para `Africa/Luanda`
 * acontece só na apresentação.
 */
export function formatTime(date: Date | string): string {
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-AO", {
    timeZone: "Africa/Luanda",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(parsedDate);
}
