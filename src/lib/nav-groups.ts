import type React from 'react';
import { BRAND } from '@/lib/brand';
import {
  LayoutDashboard,
  MapPin,
  FolderOpen,
  Users,
  Building2,
  Calculator,
  UserCheck,
  BookOpen,
  Bug,
  Gauge,
  Stamp,
  CalendarDays,
  Bell,
  Settings,
} from 'lucide-react';

/**
 * Single source of truth for every navigable destination.
 *
 * `label` is the short name (≤ 2 words) used in the sidebar, the mobile bar and
 * the breadcrumb. `title` is the long page heading (falls back to `label`) used
 * by <PageHeader>, `document.title` and the workspace tab strip. Keep the two in
 * sync here — never hand-write a destination name in a page.
 */
export type NavItem = {
  href: string;
  icon: React.ElementType;
  label: string;
  /** Long page heading. Defaults to `label`. */
  title?: string;
  /** One-line description shown under the page heading. */
  subtitle?: string;
  roles: string[] | null;
  /**
   * Explicit per-role position in the phone bottom bar (mobile pass
   * 2026-09-06, docs/research/mobile-synthesis.md §2 — the table there is the
   * truth). Lower = earlier. A role that is not listed here for an item
   * still sees it: it lands in the « Plus » sheet (roles with ≥ 5
   * destinations) or after the ordered items in the bar (roles with ≤ 4).
   * `mobileBarFor()` applies the combo rule.
   */
  mobileOrder?: Partial<Record<string, number>>;
  /** Shorter label for the bottom bar when `label` reads wrong there (« Terrain » → « Missions »). */
  mobileLabel?: string;
  /** Global `g`-chord that navigates here (see hooks/use-hotkeys.ts). */
  hotkey?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
  /** `footer` groups render in the sidebar help menu, not in the nav list. */
  placement?: 'nav' | 'footer';
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Opérations',
    items: [
      // No dashboard for the Chiffreur and the Agent de terrain (owner 2026-12-17):
      // they open straight on their list (Chiffrage, Missions).
      { href: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord', roles: ['Admin', "Responsable d'équipe", 'Gestionnaire'], mobileOrder: { Admin: 1, "Responsable d'équipe": 1, Gestionnaire: 3 }, hotkey: 'g t' },
      { href: '/monitoring', icon: Gauge, label: "Suivi d'équipe", subtitle: 'Funnel des étapes — combien de dossiers ont franchi chaque étape.', roles: ['Admin', "Responsable d'équipe"], hotkey: 'g s' },
      { href: '/dossiers', icon: FolderOpen, label: 'Dossiers', subtitle: 'Gérer et suivre tous les dossiers de sinistres', roles: ['Admin', "Responsable d'équipe", 'Gestionnaire'], mobileOrder: { Admin: 2, "Responsable d'équipe": 2, Gestionnaire: 1 }, hotkey: 'g d' },
      { href: '/mes-rappels', icon: Bell, label: 'Rappels', title: 'Mes rappels', roles: ['Admin', "Responsable d'équipe", 'Gestionnaire'], mobileOrder: { Admin: 3, "Responsable d'équipe": 3, Gestionnaire: 2 }, hotkey: 'g r' },
      { href: '/consultation', icon: BookOpen, label: 'Consultation', subtitle: 'Consulter tous les dossiers de sinistres (lecture seule)', roles: ['Admin', "Responsable d'équipe", 'Gestionnaire', 'Directeur', 'Directeur des opérations', 'Directeur technique'], mobileOrder: { Gestionnaire: 4, Directeur: 1, 'Directeur des opérations': 1, 'Directeur technique': 1 } },
      { href: '/compagnies', icon: Building2, label: 'Compagnies', subtitle: 'Sélectionnez une compagnie partenaire pour consulter ses indicateurs et dossiers.', roles: ['Admin', "Responsable d'équipe"] },
    ],
  },
  {
    label: 'Assignations',
    items: [
      { href: '/assignations-chiffrage', icon: Calculator, label: 'Chiffrage', title: 'Assignations au chiffrage', roles: ['Admin', "Responsable d'équipe", 'Chiffreur'], mobileOrder: { Admin: 4, "Responsable d'équipe": 4, Chiffreur: 1 }, hotkey: 'g c' },
      { href: '/assignations-atg', icon: UserCheck, label: 'Terrain', title: 'Missions terrain', roles: ['Admin', "Responsable d'équipe", 'Agent de Terrain'], mobileOrder: { 'Agent de Terrain': 1 }, mobileLabel: 'Missions', hotkey: 'g m' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/utilisateurs', icon: Users, label: 'Utilisateurs', subtitle: 'Ajouter, gérer et assigner des rôles aux utilisateurs.', roles: ['Admin'], hotkey: 'g u' },
      { href: '/tampons', icon: Stamp, label: 'Tampons', subtitle: 'Gérez les tampons utilisés pour signer les devis et documents générés.', roles: ['Admin'] },
      { href: '/jours-feries', icon: CalendarDays, label: 'Jours fériés', subtitle: 'Dates pendant lesquelles les délais ne sont pas comptés (compteur hors délai).', roles: ['Admin', 'Directeur', 'Directeur des opérations', 'Directeur technique'], mobileOrder: { Directeur: 2, 'Directeur des opérations': 2, 'Directeur technique': 2 } },
      { href: '/sites', icon: MapPin, label: 'Sites', subtitle: 'Zones où un rendez-vous peut être planifié : l’adresse doit nommer l’une d’elles.', roles: ['Admin', 'Directeur', 'Directeur des opérations', 'Directeur technique'] },
    ],
  },
  {
    label: 'Aide',
    placement: 'footer',
    items: [
      { href: '/signaler-bug', icon: Bug, label: 'Signaler un bug', roles: null },
    ],
  },
];

/** Routes that are reachable but not sidebar destinations (breadcrumb labels). */
export const EXTRA_ROUTES: Record<string, { label: string; parent?: string }> = {
  '/chiffrage': { label: 'Chiffrage', parent: '/assignations-chiffrage' },
  '/devis-editor': { label: 'Éditeur de devis', parent: '/assignations-chiffrage' },
};

/** Flat list of every nav item, in sidebar order. */
export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** Most destinations a phone bottom bar holds before « Plus ». */
export const MOBILE_BAR_MAX = 4;

export interface MobileBar {
  /** Destinations painted as tabs, in order (≤ 4). */
  bar: NavItem[];
  /** Destinations that only live in the « Plus » sheet (empty when `hasPlus` is false). */
  overflow: NavItem[];
  /** True → a fifth « Plus » tab holds the overflow; false → every destination is a tab. */
  hasPlus: boolean;
}

/**
 * Combo rule for the phone bottom bar (mobile-synthesis §2, A1): a role that
 * sees ≤ 4 destinations gets them all (nothing hidden); a role that sees ≥ 5
 * gets its top 4 by `mobileOrder` + « Plus ». `items` is the
 * role-and-grant-filtered list from `useVisibleNav()` (sidebar order), so a
 * per-user grant lands in the bar of a small role and in « Plus » of a large
 * one. « Signaler un bug » is a footer item, never a tab.
 */
export function mobileBarFor(items: NavItem[], role: string | undefined): MobileBar {
  const destinations = items.filter((i) => i.href !== '/signaler-bug');
  const orderOf = (i: NavItem) => (role ? i.mobileOrder?.[role] : undefined) ?? Number.POSITIVE_INFINITY;
  const ranked = destinations
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => orderOf(a.item) - orderOf(b.item) || a.idx - b.idx)
    .map((x) => x.item);
  if (ranked.length <= MOBILE_BAR_MAX) return { bar: ranked, overflow: [], hasPlus: false };
  return { bar: ranked.slice(0, MOBILE_BAR_MAX), overflow: ranked.slice(MOBILE_BAR_MAX), hasPlus: true };
}

/** Label painted under a bottom-bar icon (falls back to the short `label`). */
export function mobileLabelFor(item: NavItem): string {
  return item.mobileLabel ?? item.label;
}

/* ── Phone areas (mobile redesign 2026-09-14) ─────────────────────────────
   Claude Design handoff (`Phone.dc.html`): the phone bottom bar has at most
   FIVE fixed tabs — Pilotage · Travail · Chiffrage · Terrain · Admin — and a
   tab's sub-destinations live in the TOP bar: a 30 px segment toggle
   (Dossiers | Rappels, Tableau de bord | Suivi d'équipe) or, for Admin, a
   scrollable chips row (Utilisateurs · Compagnies · Tampons · Jours fériés).
   An area with no destination visible to the role is dropped; an area with a
   single destination is a plain tab whose page title sits in the bar.
   Supersedes the 2026-09-06 combo rule (`mobileBarFor`, kept for reference). */

export type MobileAreaKey = 'pilotage' | 'travail' | 'chiffrage' | 'terrain' | 'admin';

export interface MobileArea {
  key: MobileAreaKey;
  /** Tab label (≤ 9 characters — one line under a 24 px icon). */
  label: string;
  icon: React.ElementType;
  /** Sub-destinations, in segment / chip order. */
  hrefs: string[];
  /** How the sub-destinations are shown in the top bar. */
  sub: 'segments' | 'chips';
  /** Title painted in the bar when the area shows chips (the chips carry the destination). */
  title?: string;
}

export const MOBILE_AREAS: MobileArea[] = [
  { key: 'pilotage', label: 'Pilotage', icon: Gauge, hrefs: ['/dashboard', '/monitoring'], sub: 'segments' },
  { key: 'travail', label: 'Travail', icon: FolderOpen, hrefs: ['/dossiers', '/mes-rappels', '/consultation'], sub: 'segments' },
  { key: 'chiffrage', label: 'Chiffrage', icon: Calculator, hrefs: ['/assignations-chiffrage'], sub: 'segments' },
  { key: 'terrain', label: 'Terrain', icon: UserCheck, hrefs: ['/assignations-atg'], sub: 'segments' },
  { key: 'admin', label: 'Admin', icon: Settings, hrefs: ['/utilisateurs', '/compagnies', '/tampons', '/jours-feries', '/sites'], sub: 'chips', title: 'Administration' },
];

export interface ResolvedMobileArea extends MobileArea {
  /** The area's destinations the current user may see, in order (never empty). */
  items: NavItem[];
}

/**
 * The phone areas for a user, from the role-and-grant-filtered nav items
 * (`useVisibleNav().items`). Areas with nothing visible are dropped.
 */
export function mobileAreasFor(items: NavItem[]): ResolvedMobileArea[] {
  const byHref = new Map(items.map((i) => [i.href, i] as const));
  return MOBILE_AREAS.map((a) => ({
    ...a,
    items: a.hrefs.map((h) => byHref.get(h)).filter((x): x is NavItem => !!x),
  })).filter((a) => a.items.length > 0);
}

/** The area a pathname belongs to (longest matching destination), or null. */
export function mobileAreaForPath(areas: ResolvedMobileArea[], pathname: string): ResolvedMobileArea | null {
  let best: ResolvedMobileArea | null = null;
  let bestLen = -1;
  for (const a of areas) {
    for (const i of a.items) {
      if ((pathname === i.href || pathname.startsWith(`${i.href}/`)) && i.href.length > bestLen) {
        best = a;
        bestLen = i.href.length;
      }
    }
  }
  if (best) return best;
  // Reachable-but-not-nav routes (/chiffrage/[id], /devis-editor) belong to their parent's area.
  const extra = Object.keys(EXTRA_ROUTES).find((h) => pathname === h || pathname.startsWith(`${h}/`));
  const parent = extra ? EXTRA_ROUTES[extra].parent : undefined;
  return parent ? areas.find((a) => a.items.some((i) => i.href === parent)) ?? null : null;
}

/**
 * Returns true iff this nav item is visible to the given role. A null `roles`
 * means "everyone"; otherwise the role must be in the list.
 */
export function isItemVisibleToRole(item: NavItem, role: string | undefined): boolean {
  if (!item.roles) return true;
  if (!role) return false;
  return item.roles.includes(role);
}

/**
 * First nav route the given role can see, walking groups in declaration order.
 * Used to silently redirect users who land on a page their role can't access.
 * Falls back to `/signaler-bug` (universally visible) if nothing matches.
 */
export function getDefaultRouteForRole(role: string | undefined): string {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (isItemVisibleToRole(item, role)) return item.href;
    }
  }
  return '/signaler-bug';
}

/** Nav item whose href is the longest prefix of `pathname` (or null). */
export function findNavItem(pathname: string): NavItem | null {
  let best: NavItem | null = null;
  for (const item of NAV_ITEMS) {
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
      if (!best || item.href.length > best.href.length) best = item;
    }
  }
  return best;
}

/** Short label for a top-level route segment ("/dossiers" → "Dossiers"). */
export function labelForRoute(href: string): string | null {
  const item = NAV_ITEMS.find((i) => i.href === href);
  if (item) return item.label;
  const extra = EXTRA_ROUTES[href];
  return extra ? extra.label : null;
}

/** Long page heading for a nav route ("/assignations-chiffrage" → "Assignations au chiffrage"). */
export function titleForRoute(href: string): string | null {
  const item = NAV_ITEMS.find((i) => i.href === href);
  if (item) return item.title ?? item.label;
  return labelForRoute(href);
}

/**
 * Always read the brand — never a literal. A hardcoded name here is what put
 * « Dashboard · SL-auto » in the tab of a differently-branded build, because
 * the sidebar took the brand and the title took the string.
 */
export const APP_NAME = BRAND.productName;

/** `document.title` convention — one place, so every surface agrees. */
export function documentTitle(pageTitle?: string | null): string {
  return pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
}
