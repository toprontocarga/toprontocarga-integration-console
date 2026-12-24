import { env } from "@/lib/env";

type LogLevel = "info" | "warn" | "error";

export type LogContext = Record<string, unknown>;

/** Turns an unknown thrown value into a plain, serialisable object. */
function serializeError(error: unknown) {
  if (error instanceof Error) {
    const { digest } = error as Error & { digest?: string };
    return { name: error.name, message: error.message, stack: error.stack, digest };
  }
  return { value: String(error) };
}

function write(level: LogLevel, message: string, context?: LogContext) {
  const entry = { level, message, timestamp: new Date().toISOString(), ...context };
  // Single sink for the whole app — plug an error-tracking service (e.g. Sentry) in here.
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else if (env.NODE_ENV !== "production") console.info(entry);
}

/** Structured logger: use instead of calling `console.*` directly. */
export const logger = {
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  error: (message: string, error?: unknown, context?: LogContext) =>
    write("error", message, {
      ...context,
      ...(error === undefined ? {} : { error: serializeError(error) }),
    }),
};
