// Public API of the feature: other modules import only from here.
export { listSupportQueue, getSupportConversation } from "./queries/support-queries";
export { SupportFilters, SupportQueue } from "./components/SupportQueue";
export { SupportConversationView } from "./components/SupportConversationView";
export { SupportLiveBar } from "./components/SupportLiveBar";
export { SupportMessageList } from "./components/SupportMessageList";
export { hubMessageFrame, sseFrame, supportHub } from "./realtime/support-stream";
export {
  setSupportSourceFactory,
  type SupportEventSink,
  type SupportEventSource,
  type SupportEventSourceFactory,
} from "./realtime/support-hub";
export { SUPPORT_MESSAGE_MAX_LENGTH, SUPPORT_STREAM_HEARTBEAT_MS } from "./constants";
export {
  supportConversationDetailSchema,
  supportConversationSummarySchema,
  supportMessageSchema,
} from "./schemas/support.schema";
export { parseSupportFilter, supportConversationHref } from "./utils";
export type {
  SupportConversationDetail,
  SupportConversationResult,
  SupportConversationSummary,
  SupportLiveEvent,
  SupportMessage,
  SupportQueueFilter,
  SupportQueueResult,
} from "./types";
