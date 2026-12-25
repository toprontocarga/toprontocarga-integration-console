import { NextResponse, type NextRequest } from "next/server";
import { getOutboxMessages } from "@/features/outbox";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Outbox polled by the outbox page every few seconds. The browser never calls the backend: this
 * handler asks it as the service admin. 400 for a filter the backend would refuse, 502 when the
 * backend failed, so the page keeps showing the last list it got.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const result = await getOutboxMessages({
    to: searchParams.get("to") ?? undefined,
    channel: searchParams.get("channel") ?? undefined,
  });

  if (result.status === "ok") {
    return NextResponse.json(
      { messages: result.messages, fetchedAt: result.fetchedAt },
      { headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { message: result.message },
    { status: result.status === "invalid" ? 400 : 502, headers: NO_STORE },
  );
}
