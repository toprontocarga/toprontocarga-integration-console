"use client";

import { useState } from "react";
import type { OutboxMessage } from "../types";
import { unseenMessageIds } from "../utils";

export interface UnseenMessages {
  /** Messages that arrived after the page first showed the list. */
  unseenIds: ReadonlySet<string>;
  markAllSeen: () => void;
}

function idsOf(messages: readonly OutboxMessage[]): Set<string> {
  return new Set(messages.map((message) => message.id));
}

/**
 * Tells which messages are new. The first list the page shows is the baseline (already seen);
 * every message that a later poll brings is new until the team marks them as seen. If the first
 * load failed, the first list that arrives becomes the baseline instead.
 */
export function useUnseenMessages(messages: readonly OutboxMessage[] | undefined): UnseenMessages {
  const [seenIds, setSeenIds] = useState<ReadonlySet<string> | null>(() =>
    messages ? idsOf(messages) : null,
  );

  // Baseline from the first list that arrives (state adjusted while rendering, not in an effect)
  if (seenIds === null && messages) {
    setSeenIds(idsOf(messages));
  }

  const unseenIds = new Set(seenIds && messages ? unseenMessageIds(messages, seenIds) : []);

  const markAllSeen = () => {
    if (!messages) return;
    setSeenIds((previous) => new Set([...(previous ?? []), ...idsOf(messages)]));
  };

  return { unseenIds, markAllSeen };
}
