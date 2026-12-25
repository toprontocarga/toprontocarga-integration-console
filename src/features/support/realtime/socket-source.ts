import "server-only";
import { io, type Socket } from "socket.io-client";
import { env } from "@/lib/env";
import { getAdminAccessToken, invalidateAdminAccessToken } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { logger } from "@/lib/logger";
import {
  supportConversationSummarySchema,
  supportRealtimeMessageSchema,
} from "../schemas/support.schema";
import type { SupportEventSink, SupportEventSource } from "./support-hub";

/** Namespace and events of the admin API's support gateway (`AdminSupportGateway`). */
export const SUPPORT_GATEWAY = {
  namespace: "/support",
  queueNew: "support:queue_new",
  message: "support:message",
  exception: "exception",
} as const;

/** Wait before trying again after the gateway refused the token. */
const REFUSED_RETRY_MS = 5_000;

export interface SocketSourceOptions {
  /** Defaults to socket.io-client's `io`; tests pass a fake socket. */
  connect?: (url: string, options: Parameters<typeof io>[1]) => Socket;
  getToken?: () => Promise<string>;
  invalidateToken?: (token: string) => void;
}

/**
 * The server's WebSocket to the `/support` namespace of the admin API, as the service admin.
 * The gateway checks the token only when the socket connects, so `auth` is a function: every
 * (re)connection asks the session for a valid token. A refused token is dropped, and the next
 * attempt logs in again. Payloads are checked before they reach the pages.
 */
export function createSocketSupportSource(
  sink: SupportEventSink,
  options: SocketSourceOptions = {},
): SupportEventSource {
  const connect = options.connect ?? io;
  const getToken = options.getToken ?? getAdminAccessToken;
  const invalidateToken = options.invalidateToken ?? invalidateAdminAccessToken;
  let lastToken: string | null = null;
  let closed = false;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const socket = connect(`${env.ADMIN_API_URL}${SUPPORT_GATEWAY.namespace}`, {
    transports: ["websocket"],
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 15_000,
    auth: (callback) => {
      getToken().then(
        (token) => {
          lastToken = token;
          callback({ token });
        },
        (error: unknown) => {
          logger.warn("Support gateway: no admin session", { message: getErrorMessage(error) });
          callback({});
        },
      );
    },
  });

  socket.on("connect", () => sink.status("live"));
  socket.on("connect_error", (error: Error) => {
    logger.warn("Support gateway unreachable", { message: error.message });
    sink.status("down");
  });
  socket.on("disconnect", (reason: string) => {
    sink.status("down");
    // socket.io does not reconnect by itself when the server closed the socket (a refused token)
    if (reason === "io server disconnect" && !closed) {
      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (!closed) socket.connect();
      }, REFUSED_RETRY_MS);
      retryTimer.unref?.();
    }
  });
  socket.on(SUPPORT_GATEWAY.exception, () => {
    logger.warn("Support gateway refused the service admin's token");
    if (lastToken) invalidateToken(lastToken);
    lastToken = null;
  });

  socket.on(SUPPORT_GATEWAY.queueNew, (payload: unknown) => {
    const parsed = supportConversationSummarySchema.safeParse(payload);
    if (parsed.success) {
      sink.event({ type: "queue_new", conversation: parsed.data });
    } else {
      logger.warn("Support gateway: unexpected new conversation", { issues: parsed.error.issues });
    }
  });
  socket.on(SUPPORT_GATEWAY.message, (payload: unknown) => {
    const parsed = supportRealtimeMessageSchema.safeParse(payload);
    if (parsed.success) {
      sink.event({ type: "message", payload: parsed.data });
    } else {
      logger.warn("Support gateway: unexpected message", { issues: parsed.error.issues });
    }
  });

  return {
    close() {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
}
