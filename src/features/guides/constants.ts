import type { ApiDocsId } from "@/constants/api-docs";
import { ROUTES } from "@/constants/routes";
import type { GuidePageLink, GuideTeamId } from "./types";

export const GUIDE_TEAM_TABS: readonly { id: GuideTeamId; label: string }[] = [
  { id: "customer", label: "Equipa do cliente" },
  { id: "driver", label: "Equipa do motorista" },
];

export const DEFAULT_GUIDE_TEAM: GuideTeamId = "customer";

/**
 * The collection the backend keeps next to its code. The backend repository is private, so the
 * link only opens for people with access to it; the collection is never copied here, because the
 * console repository is public.
 */
export const POSTMAN_COLLECTION_URL =
  "https://github.com/toprontocarga/toprontocarga-backend/blob/develop/postman_collection.json";

/** Name and audience of each API, in the order the guides list them. */
export const API_DOCS_INFO: readonly { id: ApiDocsId; name: string; usedBy: string }[] = [
  { id: "customer", name: "Customer API", usedBy: "App do cliente" },
  { id: "driver", name: "Driver API", usedBy: "App do motorista" },
  { id: "business", name: "Business API", usedBy: "Contas de empresa" },
  { id: "admin", name: "Admin API", usedBy: "Backoffice (a consola usa-a por trás)" },
];

/**
 * Console pages the steps link to. The labels are the menu labels (a test checks them), with the
 * tab of the page in the link when the step needs one.
 */
export const GUIDE_PAGES = {
  outbox: { label: "Caixa de saída", href: ROUTES.outbox },
  users: { label: "Utilizadores", href: ROUTES.users },
  personas: { label: "Personas", href: ROUTES.personas },
  approvals: { label: "Aprovações", href: ROUTES.approvals },
  customerKyc: { label: "Aprovações", href: `${ROUTES.approvals}?queue=customer-kyc` },
  driverKyc: { label: "Aprovações", href: `${ROUTES.approvals}?queue=driver-kyc` },
  vehicles: { label: "Aprovações", href: `${ROUTES.approvals}?queue=vehicles` },
  companies: { label: "Aprovações", href: `${ROUTES.approvals}?queue=companies` },
  withdrawals: { label: "Aprovações", href: `${ROUTES.approvals}?queue=withdrawals` },
  payments: { label: "Pagamentos", href: ROUTES.payments },
  accountRecovery: { label: "Recuperação de conta", href: ROUTES.accountRecovery },
  driverSimulator: { label: "Motorista simulado", href: ROUTES.driverSimulator },
  customerSimulator: { label: "Cliente simulado", href: ROUTES.customerSimulator },
  freights: { label: "Fretes", href: ROUTES.freights },
  support: { label: "Suporte", href: ROUTES.support },
  disputes: { label: "Disputas", href: ROUTES.disputes },
  incidents: { label: "Incidentes", href: ROUTES.incidents },
  settings: { label: "Configurações", href: ROUTES.settings },
  walletLimits: { label: "Configurações", href: `${ROUTES.settings}?tab=wallet-limits` },
  catalogs: { label: "Configurações", href: `${ROUTES.settings}?tab=catalog` },
} as const satisfies Record<string, GuidePageLink>;
