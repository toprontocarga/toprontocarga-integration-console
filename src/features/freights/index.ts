// Public API of the feature: other modules import only from here.
export { listFreights } from "./queries/list-freights";
export { getFreight, getFreightChat } from "./queries/get-freight";
export { FreightFilters } from "./components/FreightFilters";
export { FreightList } from "./components/FreightList";
export { FreightDetailView } from "./components/FreightDetailView";
export { FreightChatPanel } from "./components/FreightChatPanel";
export { FreightStatusBadge } from "./components/FreightStatusBadge";
export { FreightStatusWatcher } from "./components/FreightStatusWatcher";
export { ChatComposer } from "./components/ChatComposer";
export { RatingForm } from "./components/RatingForm";
export { chatMessageFormSchema, ratingFormSchema } from "./schemas/freight-actions.schema";
export {
  FREIGHT_REF_HINT,
  freightHref,
  freightStatusLabel,
  parseFreightFilter,
  parseFreightRef,
} from "./utils";
export type {
  FreightChatResult,
  FreightDetail,
  FreightFilter,
  FreightListResult,
  FreightLookupResult,
  FreightSummary,
} from "./types";
