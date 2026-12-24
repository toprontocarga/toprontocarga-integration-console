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
 * Montante em cêntimos inteiros formatado no padrão `pt-AO`: `formatCurrency(450000)` → "4 500,00 Kz".
 *
 * @remarks Montantes viajam sempre em cêntimos inteiros; a conversão só acontece na apresentação.
 */
export function formatCurrency(amountCents: number, currency = "AOA"): string {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}

/** Data e hora no fuso de Luanda: "13/05/2026, 14:05". */
export function formatDateTime(date: Date | string): string {
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-AO", {
    timeZone: "Africa/Luanda",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsedDate);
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
