import { HttpResponse } from "msw";

/** Success body of every backend route: `{ message, data }`. */
export function envelope<T>(data: T, message = "OK") {
  return HttpResponse.json({ message, data });
}

/** Error body of the backend (RFC 9457 problem+json from its global exception filter). */
export function problem(status: number, code: string, detail: string) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Error",
      status,
      detail,
      code,
      timestamp: new Date().toISOString(),
    },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}
