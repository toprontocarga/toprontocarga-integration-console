import {
  ArrowLeftRight,
  BookOpen,
  CarFront,
  CircleAlert,
  ClipboardCheck,
  Gauge,
  Headset,
  Inbox,
  KeyRound,
  Package,
  Scale,
  Settings,
  UserRoundCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";

interface NavItemBase {
  key: string;
  /** UI copy (pt) */
  label: string;
  icon: LucideIcon;
}

/** Navigates to a page that already exists. */
export interface NavLinkItem extends NavItemBase {
  kind: "link";
  href: string;
}

/** Planned page (a later phase of the plan): shown disabled with a "coming soon" tag. */
export interface NavComingSoonItem extends NavItemBase {
  kind: "comingSoon";
}

export type NavItem = NavLinkItem | NavComingSoonItem;

export interface NavSection {
  title: string;
  items: readonly NavItem[];
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    title: "Geral",
    items: [
      { key: "overview", kind: "link", label: "Visão geral", icon: Gauge, href: ROUTES.overview },
      { key: "guides", kind: "link", label: "Guias", icon: BookOpen, href: ROUTES.guides },
    ],
  },
  {
    title: "Contas",
    items: [
      { key: "outbox", kind: "link", label: "Caixa de saída", icon: Inbox, href: ROUTES.outbox },
      { key: "users", kind: "link", label: "Utilizadores", icon: Users, href: ROUTES.users },
      {
        key: "personas",
        kind: "link",
        label: "Personas",
        icon: UserRoundCog,
        href: ROUTES.personas,
      },
      {
        key: "approvals",
        kind: "link",
        label: "Aprovações",
        icon: ClipboardCheck,
        href: ROUTES.approvals,
      },
      { key: "payments", kind: "link", label: "Pagamentos", icon: Wallet, href: ROUTES.payments },
      {
        key: "account-recovery",
        kind: "link",
        label: "Recuperação de conta",
        icon: KeyRound,
        href: ROUTES.accountRecovery,
      },
    ],
  },
  {
    title: "Simuladores",
    items: [
      {
        key: "driver-simulator",
        kind: "link",
        label: "Motorista simulado",
        icon: CarFront,
        href: ROUTES.driverSimulator,
      },
      {
        key: "customer-simulator",
        kind: "link",
        label: "Cliente simulado",
        icon: ArrowLeftRight,
        href: ROUTES.customerSimulator,
      },
    ],
  },
  {
    title: "Operação",
    items: [
      { key: "freights", kind: "link", label: "Fretes", icon: Package, href: ROUTES.freights },
      { key: "support", kind: "link", label: "Suporte", icon: Headset, href: ROUTES.support },
      { key: "disputes", kind: "link", label: "Disputas", icon: Scale, href: ROUTES.disputes },
      {
        key: "incidents",
        kind: "link",
        label: "Incidentes",
        icon: CircleAlert,
        href: ROUTES.incidents,
      },
      {
        key: "settings",
        kind: "link",
        label: "Configurações",
        icon: Settings,
        href: ROUTES.settings,
      },
    ],
  },
];

/** The overview matches only "/", every other link also matches its sub-pages. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.kind !== "link") return false;
  if (item.href === ROUTES.overview) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
