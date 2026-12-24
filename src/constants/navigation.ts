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
      { key: "guides", kind: "comingSoon", label: "Guias", icon: BookOpen },
    ],
  },
  {
    title: "Contas",
    items: [
      { key: "outbox", kind: "comingSoon", label: "Caixa de saída", icon: Inbox },
      { key: "users", kind: "comingSoon", label: "Utilizadores", icon: Users },
      { key: "personas", kind: "comingSoon", label: "Personas", icon: UserRoundCog },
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
      { key: "driver-simulator", kind: "comingSoon", label: "Motorista simulado", icon: CarFront },
      {
        key: "customer-simulator",
        kind: "comingSoon",
        label: "Cliente simulado",
        icon: ArrowLeftRight,
      },
    ],
  },
  {
    title: "Operação",
    items: [
      { key: "freights", kind: "comingSoon", label: "Fretes", icon: Package },
      { key: "support", kind: "comingSoon", label: "Suporte", icon: Headset },
      { key: "disputes", kind: "comingSoon", label: "Disputas", icon: Scale },
      { key: "incidents", kind: "comingSoon", label: "Incidentes", icon: CircleAlert },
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
