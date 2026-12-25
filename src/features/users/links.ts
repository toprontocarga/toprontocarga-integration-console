import { ROUTES } from "@/constants/routes";
import type { DevUser } from "./types";

/** Approval queues of the approvals page that act on one account (`?queue=`). */
export type AccountApprovalQueue =
  "customer-kyc" | "driver-kyc" | "vehicles" | "companies" | "withdrawals";

function withQuery(path: string, params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, value);
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/** Page of one account. */
export function userHref(userId: string): string {
  return `${ROUTES.users}/${encodeURIComponent(userId)}`;
}

/** Approvals page on a queue; the driver KYC queue also finds the driver (`?q=`). */
export function approvalsHref(queue: AccountApprovalQueue, userId?: string): string {
  return withQuery(ROUTES.approvals, { queue, q: queue === "driver-kyc" ? userId : undefined });
}

/** Payments page already showing the account's wallet. */
export function paymentsHref(userId: string): string {
  return withQuery(ROUTES.payments, { q: userId });
}

/** Account recovery page already showing the customer. */
export function accountRecoveryHref(userId: string): string {
  return withQuery(ROUTES.accountRecovery, { q: userId });
}

/** Outbox filtered by the account's phone (or email when there is no phone). */
export function accountOutboxHref(user: Pick<DevUser, "phone" | "email">): string {
  return withQuery(ROUTES.outbox, { to: user.phone ?? user.email ?? undefined });
}

/** Freights the account sent or drives. */
export function accountFreightsHref(userId: string): string {
  return withQuery(ROUTES.freights, { userId });
}

export interface AccountAction {
  label: string;
  href: string;
}

/** Pages of the console that act on this account, in the order the team usually needs them. */
export function accountActions(user: DevUser): AccountAction[] {
  const actions: AccountAction[] = [];
  if (user.phone || user.email) {
    actions.push({ label: "Mensagens enviadas", href: accountOutboxHref(user) });
  }
  if (user.role === "CUSTOMER") {
    actions.push({ label: "KYC de clientes", href: approvalsHref("customer-kyc") });
  }
  if (user.role === "DRIVER") {
    actions.push({ label: "KYC do motorista", href: approvalsHref("driver-kyc", user.id) });
    actions.push({ label: "Veículos por verificar", href: approvalsHref("vehicles") });
  }
  if (user.wallet) actions.push({ label: "Pagamentos", href: paymentsHref(user.id) });
  if (user.role === "CUSTOMER") {
    actions.push({ label: "Recuperação de conta", href: accountRecoveryHref(user.id) });
  }
  actions.push({ label: "Fretes", href: accountFreightsHref(user.id) });
  return actions;
}
