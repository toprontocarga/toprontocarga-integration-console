import { getErrorMessage } from "@/lib/api/errors";

/** A backend read as the page received it: a failing route shows its error in its own panel. */
export type LoadResult<T> = { status: "ok"; value: T } | { status: "error"; message: string };

/** Runs one read and keeps a failure as a value, so the other reads of the page still show. */
export async function loadResult<T>(read: () => Promise<{ data: T }>): Promise<LoadResult<T>> {
  try {
    const { data } = await read();
    return { status: "ok", value: data };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}
