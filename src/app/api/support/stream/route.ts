import { hubMessageFrame, SUPPORT_STREAM_HEARTBEAT_MS, supportHub } from "@/features/support";
import { getConsoleUser, SESSION_REQUIRED_MESSAGE } from "@/lib/auth/console-session";

// A stream per open page: never cached, never prerendered
export const dynamic = "force-dynamic";

/** Browser reconnect delay after the stream dropped (EventSource `retry`). */
const RECONNECT_MS = 3_000;

/**
 * Support events for the browser as Server-Sent Events: new conversations and messages pushed by
 * the admin API's `/support` gateway, plus the state of the server's link to it. The server holds
 * the WebSocket and the admin token; the page only gets the events. `no-transform` keeps the
 * response out of compression, which would hold the frames back. The stream never calls the
 * backend per request, so it checks the console session itself.
 */
export async function GET(request: Request): Promise<Response> {
  if (!(await getConsoleUser())) {
    return Response.json({ message: SESSION_REQUIRED_MESSAGE }, { status: 401 });
  }
  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          stop();
        }
      };

      send(`retry: ${RECONNECT_MS}\n\n`);
      const unsubscribe = supportHub().subscribe((message) => send(hubMessageFrame(message)));
      const heartbeat = setInterval(() => send(": ping\n\n"), SUPPORT_STREAM_HEARTBEAT_MS);

      stop = () => {
        stop = () => {};
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed by the client
        }
      };
      request.signal.addEventListener("abort", () => stop());
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
