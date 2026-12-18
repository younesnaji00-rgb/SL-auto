'use client';

import { PageHeader } from '@/components/layout/page-header';
import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  collectionGroup,
  orderBy,
  query,
} from 'firebase/firestore';
import { onSnapshot } from '@/lib/firestore-logged';
import {
  Activity,
  Gauge,
  Building2,
  Users,
  RotateCcw,
  Search,
} from 'lucide-react';
import { startOfDay, endOfDay, startOfWeek, startOfMonth, isSameDay, format } from 'date-fns';
import { useT, useLocale, dateFnsLocale, t as tGlobal } from '@/i18n';

import { useFirestore } from '@/firebase';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useCompagnies } from '@/hooks/use-compagnies';
import { compagnieInScope, compagnieKey } from '@/lib/compagnie-name';
import { useHolidays } from '@/hooks/use-holidays';
import { cn } from '@/lib/utils';
import { assureName } from '@/lib/dossier-label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { SlidingThumb } from '@/components/ui/sliding-thumb';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { roleFilterOptions, sameRole } from '@/lib/role-access';
import { CompagnieScopeNote } from '@/components/dossiers/compagnie-scope-note';
// Mobile pass 2026-09-06 (mobile-synthesis §4 / research §2): the two wide
// stat tables are FIGURE COMPARISON, so they keep a real `<table>` — frozen
// identifier column, a viewport-wide scroll region with a `ScrollFade` cue,
// and a phone column set of « identifier + ≤ 3 figures » with the rest behind
// a « Colonnes » bottom sheet. The KPI tiles go 2-up; the volume bar list
// stacks its label above a full-width bar (density §7 BarList).
import { useIsPhone } from '@/hooks/use-viewport-class';
import { ScrollFade } from '@/components/ui/scroll-fade';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { Columns3 } from 'lucide-react';

import {
  STEP_KEYS,
  STEP_LABELS,
  STEP_LABELS_SHORT,
  computeStepCountsRealiseAllTime,
  dossiersForStep,
  dossiersNotForStep,
  type FunnelDossier,
  type StepKey,
  type WorkflowLog,
} from './funnel';
import {
  STAGE_HAS_SLA,
  buildSlaItems,
  computeCycleTimes,
  computeHeadline,
  computeStepMeasures,
  dossiersForStepMeasure,
  computePerCompagnieMeasures,
  computePerUserMeasures,
  formatBusinessHours,
  type ChiffrageAssignment,
  type TerrainMission,
  type CycleTimeRow,
  type GroupMeasures,
  type Headline,
} from './metrics';

type DrawerMode = 'realise' | 'nonRealise' | 'horsDelai';
import { DossierDrawer } from './dossier-drawer';
// Mobile redesign 2026-09-14: below md the header filters, the headline tiles
// and the tab list are replaced by scope pills + KPI line + funnel + team
// cards (phone-suivi.tsx); the compagnie / user tables keep their phone form.
import { PhoneSuivi, PhoneSuiviPills } from './phone-suivi';

const tabular = { fontVariantNumeric: 'tabular-nums' as const };

type Vue = 'global' | 'compagnie' | 'user';
const VUES: Vue[] = ['global', 'compagnie', 'user'];

/**
 * The selected period, printed in the captions ("· 1–7 sept.") so a number two
 * screens below the filters still says which period it counts (NN/g sticky
 * headers: persistence only pays when the element is needed constantly — a
 * self-describing caption costs no screen space).
 */
const formatPeriodLabel = (from: Date | null, to: Date | null): string => {
  const thisYear = new Date().getFullYear();
  const day = (d: Date, withMonth: boolean) => {
    const pattern = withMonth ? (d.getFullYear() === thisYear ? 'd MMM' : 'd MMM yyyy') : 'd';
    return format(d, pattern, { locale: dateFnsLocale() });
  };
  if (!from && !to) return tGlobal('toute la période');
  if (from && to) {
    if (isSameDay(from, to)) return day(from, true);
    const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear();
    return sameMonth ? `${day(from, false)}–${day(to, true)}` : `${day(from, true)} – ${day(to, true)}`;
  }
  if (from) return `${tGlobal('depuis le')} ${day(from, true)}`;
  return `${tGlobal("jusqu'au")} ${day(to as Date, true)}`;
};

/**
 * First column frozen while the 13-column tables pan sideways (NN/g data
 * tables: freeze the header column when the table is wider than the screen).
 * Solid card so rows slide under it; the hairline marks the frozen edge.
 */
const STICKY_HEAD = 'sticky left-0 z-[2] min-w-[12rem] border-r border-hairline bg-card';
const STICKY_CELL =
  'sticky left-0 z-[1] border-r border-hairline bg-card font-medium [tr:hover_&]:bg-surface-2';

/**
 * « Colonnes » sheet for a phone-narrowed figure table (research §2: "the rest
 * behind a « Colonnes » bottom sheet … hiding must be easy"). The trigger is a
 * 44 px outline button beside the card title; the sheet is a check list of the
 * hideable columns in table order, plus a « Tout afficher » / « Réinitialiser »
 * pair. The identifier column is never in the list — it is the row's anchor.
 */
function PhoneColumnsControl({
  columns,
  visible,
  onChange,
  defaults,
}: {
  columns: { key: string; label: string }[];
  visible: string[];
  onChange: (next: string[]) => void;
  defaults: string[];
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-11 shrink-0 gap-1.5 md:hidden"
        onClick={() => setOpen(true)}
      >
        <Columns3 className="h-4 w-4" aria-hidden />
        {t('Colonnes')}
        <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-surface-3 px-1.5 text-[11px] font-medium tabular-nums text-ink-2">
          {visible.length}
        </span>
      </Button>
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={t('Colonnes')}
        detent="tall"
        flush
      >
        <ul className="divide-y divide-hairline">
          {columns.map((c) => {
            const checked = visible.includes(c.key);
            return (
              <li key={c.key}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() =>
                    onChange(
                      checked
                        ? visible.filter((k) => k !== c.key)
                        : columns.filter((col) => col.key === c.key || visible.includes(col.key)).map((col) => col.key),
                    )
                  }
                  className="flex min-h-[48px] w-full items-center gap-3 px-4 text-left transition-colors hover:bg-surface-2 focus:outline-none focus-visible:bg-surface-2"
                >
                  <Checkbox checked={checked} className="pointer-events-none shrink-0" tabIndex={-1} aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{t(c.label)}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => onChange(defaults)}
              className="flex min-h-[48px] w-full items-center px-4 text-left text-[15px] text-ink-2 transition-colors hover:bg-surface-2 focus:outline-none focus-visible:bg-surface-2"
            >
              {t('Réinitialiser les colonnes')}
            </button>
          </li>
        </ul>
      </BottomSheet>
    </>
  );
}

const emptyStepCounts = (): Record<StepKey, number> =>
  STEP_KEYS.reduce((acc, k) => {
    acc[k] = 0;
    return acc;
  }, {} as Record<StepKey, number>);

/** On-time share over SLA stages (mirrors metrics.ts, recomputed after row merges). */
const respectOf = (
  enDelai: Record<StepKey, number>,
  horsDelai: Record<StepKey, number>,
): number | null => {
  let onTime = 0;
  let late = 0;
  for (const k of STEP_KEYS) {
    if (!STAGE_HAS_SLA[k]) continue;
    onTime += enDelai[k];
    late += horsDelai[k];
  }
  const n = onTime + late;
  return n === 0 ? null : Math.round((onTime / n) * 100);
};

/** The dossier objects come straight from Firestore — they carry refExpert / assure at runtime. */
const dossierRef = (d: FunnelDossier): string => {
  const raw = (d as any).refExpert;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : d.id;
};
const dossierAssure = (d: FunnelDossier): string => assureName((d as any).assure);

interface UserLookup {
  byKey: Map<string, string>;
  roleByKey: Map<string, string>;
}

interface UserRow {
  user: string;
  role?: string;
  enDelai: Record<StepKey, number>;
  horsDelai: Record<StepKey, number>;
  ouverts: number;
  totalEnDelai: number;
  respectPct: number | null;
}

const ROLE_FILTER_ALL = 'Tous';

const SYSTEM_LABELS: Record<string, string> = {
  system: 'Système',
  'admin-guest': 'Invité (admin)',
  unknown: 'Inconnu',
};

/** A Firebase uid / document id: one word of 20+ letters, digits, « - » or « _ ». */
const looksLikeUid = (s: string): boolean => /^[A-Za-z0-9_-]{20,}$/.test(s);

const resolveUserName = (raw: string, lookup: UserLookup): string => {
  if (!raw) return tGlobal(SYSTEM_LABELS.unknown);
  const trimmed = raw.trim();
  if (SYSTEM_LABELS[trimmed]) return tGlobal(SYSTEM_LABELS[trimmed]);
  const direct = lookup.byKey.get(trimmed);
  if (direct) return direct;
  const lower = lookup.byKey.get(trimmed.toLowerCase());
  if (lower) return lower;
  if (trimmed.includes('@')) return trimmed.split('@')[0];
  // Only an unknown uid is shortened. Every long string used to be, so a step
  // signed with a name — « directeur des operations » — read « direct… » (QA #075).
  if (looksLikeUid(trimmed)) return `${trimmed.slice(0, 6)}…`;
  return trimmed;
};

export default function MonitoringPage() {
  const t = useT();
  const { locale } = useLocale();
  const db = useFirestore();
  const { profile } = useCurrentUser();
  const { compagnies: allCompagnies } = useCompagnies();
  const isPhone = useIsPhone();

  const [rawDossiers, setDossiers] = useState<FunnelDossier[]>([]);
  // Same scope rule as the dossiers list and the dashboard (compagnieInScope):
  // a blank compagnie or one outside the compagnies list stays visible —
  // this page used to drop the blank ones, so its counts disagreed.
  const dossiers = useMemo(() => {
    const allowed = profile?.compagnies || [];
    if (allowed.length === 0) return rawDossiers;
    const known = allCompagnies.map((c) => c.nom).filter((n): n is string => !!n);
    return rawDossiers.filter((d) => compagnieInScope(d.compagnie, allowed, known.length > 0 ? known : null));
  }, [rawDossiers, profile?.compagnies, allCompagnies]);
  const [workflowLogs, setWorkflowLogs] = useState<WorkflowLog[]>([]);
  // The SLA sources (user ruling): chiffrage assignments + terrain missions.
  const [chiffrages, setChiffrages] = useState<ChiffrageAssignment[]>([]);
  const [missions, setMissions] = useState<TerrainMission[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; nom?: string; email?: string; role?: string }>>([]);
  const [loading, setLoading] = useState(true);

  // Default = ALL TIME (owner ruling 2026-09-02 — no silent one-day scope);
  // « Tout » in the preset group brings it back after picking a period.
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  // The preset button last clicked; null once a date is typed by hand. Read
  // from the dates alone, « Semaine » on a Monday (the week starts today) and
  // « Mois » on the 1st were the same range as « Jour », so the click seemed
  // to do nothing (QA #076, filed on Monday 2026-11-23).
  const [clickedPreset, setClickedPreset] = useState<'tout' | 'jour' | 'semaine' | 'mois' | null>(null);
  const setDateFromByHand = (d: Date | null) => { setClickedPreset(null); setDateFrom(d); };
  const setDateToByHand = (d: Date | null) => { setClickedPreset(null); setDateTo(d); };
  const [selectedStep, setSelectedStep] = useState<StepKey | null>(null);
  const [selectedStepMode, setSelectedStepMode] = useState<DrawerMode>('realise');
  const [roleFilter, setRoleFilter] = useState<string>(ROLE_FILTER_ALL);
  const [userSearch, setUserSearch] = useState<string>('');
  // The tab lives in the URL (`?vue=compagnie`) so it survives reload / back and
  // can be linked from a notification (NN/g tabs: the selected tab is addressable).
  const [vue, setVue] = useState<Vue>('global');
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('vue');
    if (v && (VUES as string[]).includes(v)) setVue(v as Vue);
  }, []);
  const changeVue = (next: Vue) => {
    setVue(next);
    const url = new URL(window.location.href);
    if (next === 'global') url.searchParams.delete('vue');
    else url.searchParams.set('vue', next);
    window.history.replaceState(window.history.state, '', url);
  };
  const openDrawer = (step: StepKey, mode: DrawerMode) => {
    setSelectedStep(step);
    setSelectedStepMode(mode);
  };

  useEffect(() => {
    if (!db) return;
    const qDossiers = query(collection(db, 'dossiers'), orderBy('createdAt', 'desc'));
    const unsubDossiers = onSnapshot(
      qDossiers,
      (snap) => {
        setDossiers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
        setLoading(false);
      },
      (err) => {
        console.error('Monitoring dossier sync error:', err);
        setLoading(false);
      },
    );

    const qWorkflow = query(collectionGroup(db, 'workflow'), orderBy('date', 'desc'));
    const unsubWorkflow = onSnapshot(
      qWorkflow,
      (snap) => {
        const logs: WorkflowLog[] = snap.docs.map((d) => ({
          ...(d.data() as any),
          _dossierId: d.ref.parent.parent?.id || '',
        }));
        setWorkflowLogs(logs);
      },
      (err) => {
        console.warn('Monitoring workflow sync error:', err);
      },
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setUsers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
      },
      (err) => {
        console.warn('Monitoring users sync error:', err);
      },
    );

    // Chiffrage assignments — same collection as the Chiffrage queue.
    const unsubChiffrages = onSnapshot(
      collection(db, 'chiffrages'),
      (snap) => {
        setChiffrages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
      },
      (err) => {
        console.warn('Monitoring chiffrages sync error:', err);
      },
    );
    // Terrain missions — the planifications of every dossier (collection group,
    // read-only rule in firestore.rules).
    const unsubMissions = onSnapshot(
      collectionGroup(db, 'planifications'),
      (snap) => {
        setMissions(
          snap.docs.map((d) => ({
            id: d.id,
            dossierId: d.ref.parent.parent?.id || '',
            ...(d.data() as any),
          })),
        );
      },
      (err) => {
        console.warn('Monitoring planifications sync error:', err);
      },
    );

    return () => {
      unsubDossiers();
      unsubWorkflow();
      unsubUsers();
      unsubChiffrages();
      unsubMissions();
    };
  }, [db, profile]);

  const userLookup = useMemo<UserLookup>(() => {
    const byKey = new Map<string, string>();
    const roleByKey = new Map<string, string>();
    for (const u of users) {
      const name = (u.nom || u.email || '').trim();
      const role = (u.role || '').trim();
      if (!name && !role) continue;
      if (u.id) {
        if (name) byKey.set(u.id, name);
        if (role) roleByKey.set(u.id, role);
      }
      // Workflow entries are often signed with the nom itself (QA #075).
      if (u.nom?.trim()) {
        byKey.set(u.nom.trim(), name);
        byKey.set(u.nom.trim().toLowerCase(), name);
      }
      if (name && role) roleByKey.set(`nom:${name.toLowerCase()}`, role);
      if (u.email) {
        if (name) {
          byKey.set(u.email, name);
          byKey.set(u.email.toLowerCase(), name);
        }
        if (role) {
          roleByKey.set(u.email, role);
          roleByKey.set(u.email.toLowerCase(), role);
        }
      }
    }
    return { byKey, roleByKey };
  }, [users]);

  const range = useMemo(
    () => ({
      from: dateFrom ? startOfDay(dateFrom) : undefined,
      to: dateTo ? endOfDay(dateTo) : undefined,
    }),
    [dateFrom, dateTo],
  );

  const activePreset = useMemo<'tout' | 'jour' | 'semaine' | 'mois' | 'custom'>(() => {
    if (clickedPreset) return clickedPreset;
    if (!dateFrom && !dateTo) return 'tout';
    if (!dateFrom || !dateTo) return 'custom';
    const now = new Date();
    const today = startOfDay(now);
    const todayEnd = endOfDay(now);
    if (isSameDay(dateFrom, today) && isSameDay(dateTo, todayEnd)) return 'jour';
    const weekStart = startOfWeek(now, { locale: dateFnsLocale() });
    if (isSameDay(dateFrom, weekStart) && isSameDay(dateTo, todayEnd)) return 'semaine';
    const monthStart = startOfMonth(now);
    if (isSameDay(dateFrom, monthStart) && isSameDay(dateTo, todayEnd)) return 'mois';
    return 'custom';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clickedPreset, dateFrom, dateTo, locale]);

  const applyTout = () => {
    setClickedPreset('tout');
    setDateFrom(null);
    setDateTo(null);
  };
  const applyJour = () => {
    setClickedPreset('jour');
    setDateFrom(startOfDay(new Date()));
    setDateTo(endOfDay(new Date()));
  };
  const applySemaine = () => {
    setClickedPreset('semaine');
    setDateFrom(startOfWeek(new Date(), { locale: dateFnsLocale() }));
    setDateTo(endOfDay(new Date()));
  };
  const applyMois = () => {
    setClickedPreset('mois');
    setDateFrom(startOfMonth(new Date()));
    setDateTo(endOfDay(new Date()));
  };

  // One "now" per data/range change so every "à ce jour" measure agrees.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [dossiers, range]);

  const holidays = useHolidays();
  // Every deadline on this page is one of these clocks (chiffrage assignment,
  // terrain mission, création) — the Chiffrage/Terrain queues' own SLA rule.
  // A clock is late the moment 24 h ouvrées pass without completion — closing it
  // later never clears it (user ruling); a period counts the clocks ACTIVE in it
  // (open or closed inside it), the same set the queues show.
  const sla = useMemo(() => buildSlaItems(dossiers, chiffrages, missions, holidays, now), [dossiers, chiffrages, missions, holidays, now]);
  // One time base for the tiles: green and amber both count completions in the period.
  const stepMeasures = useMemo(() => computeStepMeasures(dossiers, range, sla), [dossiers, range, sla]);
  const globalCounts = stepMeasures.enDelai;
  const globalHorsDelaiCounts = stepMeasures.horsDelai;
  const globalRealiseAllTime = useMemo(
    () => computeStepCountsRealiseAllTime(dossiers),
    [dossiers],
  );
  const headline = useMemo(() => computeHeadline(dossiers, range, now, sla, holidays), [dossiers, range, now, sla, holidays]);
  const cycleTimes = useMemo(() => computeCycleTimes(dossiers, range, sla, holidays), [dossiers, range, sla, holidays]);
  const scopedCompagnieNames = useMemo(() => {
    const allowed = (profile?.compagnies || []).map(compagnieKey);
    const names = allCompagnies.map((c) => c.nom).filter((n): n is string => !!n);
    if (allowed.length === 0) return names;
    return names.filter((n) => allowed.includes(compagnieKey(n)));
  }, [allCompagnies, profile]);
  const perCompagnie = useMemo(
    () => computePerCompagnieMeasures(dossiers, range, sla, scopedCompagnieNames),
    [dossiers, range, sla, scopedCompagnieNames],
  );
  const perUser = useMemo(
    () => computePerUserMeasures(dossiers, workflowLogs, range, sla),
    [dossiers, workflowLogs, range, sla],
  );
  // Merge rows that resolve to the same display name (e.g. one row keyed by
  // Firebase UID for `createdBy` + another row keyed by email for
  // `lastStatusChange.by` are the same person).
  const dedupedPerUser = useMemo(() => {
    const merged = new Map<string, UserRow>();
    for (const r of perUser) {
      const name = resolveUserName(r.group, userLookup);
      const trimmed = (r.group || '').trim();
      // By uid / e-mail, else by the name the row resolved to (a workflow
      // entry signed with the nom only) — a row without its role escaped every
      // role filter (QA #058).
      const role =
        userLookup.roleByKey.get(trimmed) ??
        userLookup.roleByKey.get(trimmed.toLowerCase()) ??
        userLookup.roleByKey.get(`nom:${name.toLowerCase()}`) ??
        undefined;
      const existing = merged.get(name);
      if (existing) {
        for (const key of STEP_KEYS) {
          existing.enDelai[key] += r.enDelai[key];
          existing.horsDelai[key] += r.horsDelai[key];
        }
        existing.totalEnDelai += r.totalEnDelai;
        // Same person under two keys: the open sets may overlap, the sum is an upper bound.
        existing.ouverts += r.ouverts;
        existing.respectPct = respectOf(existing.enDelai, existing.horsDelai);
        if (!existing.role && role) existing.role = role;
      } else {
        merged.set(name, {
          user: name,
          role,
          enDelai: { ...r.enDelai },
          horsDelai: { ...r.horsDelai },
          ouverts: r.ouverts,
          totalEnDelai: r.totalEnDelai,
          respectPct: r.respectPct,
        });
      }
    }
    // Surface every user from the users collection — even those with no
    // activity in scope appear as a zero-count row.
    for (const u of users) {
      const name = (u.nom || u.email || '').trim();
      if (!name) continue;
      if (merged.has(name)) {
        if (!merged.get(name)!.role && u.role) {
          merged.get(name)!.role = u.role;
        }
        continue;
      }
      merged.set(name, {
        user: name,
        role: u.role,
        enDelai: emptyStepCounts(),
        horsDelai: emptyStepCounts(),
        ouverts: 0,
        totalEnDelai: 0,
        respectPct: null,
      });
    }
    return Array.from(merged.values()).sort((a, b) => b.totalEnDelai - a.totalEnDelai);
  }, [perUser, userLookup, users]);

  // The list's roles, plus any other label the accounts carry (QA #058).
  const roleOptions = useMemo(() => roleFilterOptions(users.map((u) => u.role)), [users]);
  const filteredPerUser = useMemo(() => {
    let rows = dedupedPerUser;
    if (roleFilter !== ROLE_FILTER_ALL) {
      // Same role whatever its spelling (canonicalRoleLabel): accounts saved
      // as « directeur » or « Responsable agents de terrain » vanished under
      // the list's labels (QA #058, retest 2026-10-26).
      rows = rows.filter((r) => sameRole(r.role, roleFilter));
    }
    const q = userSearch.toLowerCase().trim();
    if (q) {
      rows = rows.filter((r) => r.user.toLowerCase().includes(q));
    }
    return rows;
  }, [dedupedPerUser, roleFilter, userSearch]);
  const drawerRows = useMemo(() => {
    if (!selectedStep) return [];
    if (selectedStepMode === 'horsDelai') {
      return dossiersForStepMeasure(dossiers, workflowLogs, sla, range, selectedStep, 'horsDelai');
    }
    if (selectedStepMode === 'nonRealise') {
      return dossiersNotForStep(dossiers, workflowLogs, selectedStep);
    }
    // Same rows as the green bar: SLA steps from the clocks, the rest from the funnel.
    if (STAGE_HAS_SLA[selectedStep]) {
      return dossiersForStepMeasure(dossiers, workflowLogs, sla, range, selectedStep, 'enDelai');
    }
    return dossiersForStep(dossiers, workflowLogs, range, selectedStep);
  }, [selectedStep, selectedStepMode, dossiers, workflowLogs, range, sla]);

  const totalDossiersInScope = dossiers.length;
  const periodLabel = useMemo(() => formatPeriodLabel(dateFrom, dateTo), [dateFrom, dateTo]);

  const resetRange = () => {
    // Reset = the default = all time (owner 2026-09-02).
    setClickedPreset(null);
    setDateFrom(null);
    setDateTo(null);
  };

  return (
    <div className={cn('space-y-8', isPhone && 'space-y-2')}>
      {/* Phone: the header is empty (title in the bar, filters → pills) and is
          taken out of the flow so the sticky pills sit flush under the bar. */}
      <PageHeader
        className={isPhone ? 'hidden' : undefined}
        title={t("Suivi d'équipe")}
        subtitle={t('Étapes franchies et délais tenus — les délais sont ceux des assignations chiffrage et terrain (24 h ouvrées).')}
        filters={isPhone ? undefined : (
        <div data-tour="mon-periode" className="flex flex-wrap items-end gap-2">
          {/* Sliding thumb carries the selection (motion-spec addendum ter);
              the buttons stay ghost and only recolour. « Tout » = the all-time
              default (owner 2026-09-02). */}
          <div className="relative isolate flex h-10 w-full items-center gap-1 self-end overflow-x-auto rounded-md bg-surface-2 p-0.5 [scrollbar-width:none] md:w-auto [&::-webkit-scrollbar]:hidden" role="group" aria-label={t('Période')}>
            <SlidingThumb className="rounded-md bg-primary shadow-rim-filled" deps={[activePreset]} />
            {(
              [
                ['tout', 'Tout', applyTout, false],
                ['jour', 'Jour', applyJour, false],
                ['semaine', 'Semaine', applySemaine, false],
                ['mois', 'Mois', applyMois, false],
                ['custom', 'Personnalisé', undefined, true],
              ] as const
            ).map(([key, label, onClick, disabled]) => {
              const active = activePreset === key;
              return (
                <Button
                  key={key}
                  size="sm"
                  variant="ghost"
                  className={cn(
                    'relative z-[1] h-8',
                    active && 'text-primary-foreground hover:bg-transparent hover:text-primary-foreground',
                  )}
                  data-seg-active={active || undefined}
                  aria-pressed={active}
                  onClick={onClick}
                  disabled={disabled && !active}
                >
                  {t(label)}
                </Button>
              );
            })}
          </div>
          {/* The popover calendar is a fine-pointer control; phones get two
              native date fields side by side (family C). */}
          <div className="flex flex-col gap-1 max-md:hidden">
            <label className="t-label">{t('Du')}</label>
            <DatePicker value={dateFrom} onChange={setDateFromByHand} placeholder={t('Date de début')} className="w-44" />
          </div>
          <div className="flex flex-col gap-1 max-md:hidden">
            <label className="t-label">{t('Au')}</label>
            <DatePicker value={dateTo} onChange={setDateToByHand} placeholder={t('Date de fin')} className="w-44" />
          </div>
          <div className="grid w-full grid-cols-2 gap-3 md:hidden">
            <label className="flex flex-col gap-1">
              <span className="t-label">{t('Du')}</span>
              <input
                type="date"
                value={dateFrom ? format(dateFrom, 'yyyy-MM-dd') : ''}
                onChange={(e) => setDateFromByHand(e.target.value ? startOfDay(new Date(e.target.value)) : null)}
                className="h-12 w-full rounded-md border border-input bg-card px-3 text-[16px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="t-label">{t('Au')}</span>
              <input
                type="date"
                value={dateTo ? format(dateTo, 'yyyy-MM-dd') : ''}
                onChange={(e) => setDateToByHand(e.target.value ? endOfDay(new Date(e.target.value)) : null)}
                className="h-12 w-full rounded-md border border-input bg-card px-3 text-[16px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>
          <Button variant="outline" size="sm" onClick={resetRange} className="h-10 max-md:h-10 max-md:w-full">
            <RotateCcw className="mr-2 h-4 w-4" />
            {t('Réinitialiser')}
          </Button>
        </div>
        )}
      />

      {isPhone && (
        <PhoneSuiviPills
          activePreset={activePreset}
          onPreset={(p) => (p === 'tout' ? applyTout() : p === 'jour' ? applyJour() : p === 'semaine' ? applySemaine() : applyMois())}
          vue={vue}
          onChangeVue={changeVue}
        />
      )}

      {/* The account's compagnies: the one filter not chosen here (QA #059). */}
      <CompagnieScopeNote
        compagnies={profile?.compagnies}
        outOfScope={rawDossiers.length - dossiers.length}
        loading={loading}
        className={isPhone ? 'pt-2' : '-mt-4'}
      />

      {/* Page summary (Few: summary before detail) — above the tabs so the four
          numbers stay in view while a breakdown is compared against them
          (NN/g tabs: never make the reader switch tabs to compare). */}
      {/* Page summary — ONE line of figures (redesign 2026-12-18: the four big
          tiles took a full row for four numbers). */}
      {isPhone ? null : loading ? (
        <Skeleton className="-mt-4 h-5 w-[28rem] max-w-full" />
      ) : (
        totalDossiersInScope > 0 && <HeadlineRow headline={headline} periodLabel={periodLabel} />
      )}

      {isPhone && vue === 'global' && (
        <PhoneSuivi
          onChangeVue={changeVue}
          periodLabel={periodLabel}
          headline={headline}
          counts={globalCounts}
          horsDelaiCounts={globalHorsDelaiCounts}
          cycleTimes={cycleTimes}
          users={dedupedPerUser}
          totalDossiers={totalDossiersInScope}
          loading={loading}
          onSelectStep={openDrawer}
        />
      )}
      {isPhone && vue === 'compagnie' && <CompagnieView rows={perCompagnie} loading={loading} periodLabel={periodLabel} />}

      {(!isPhone || vue === 'user') && (
      <Tabs value={vue} onValueChange={(v) => changeVue(v as Vue)} className="space-y-6">
        {/* Phones: three full-width cells, icons dropped (the French labels
            already exceed the 390 px budget with them). */}
        <TabsList data-tour="mon-tabs" className={cn('max-md:w-full', isPhone && 'hidden')}>
          <TabsTrigger value="global" data-tour="mon-tab-global" className="gap-2 max-md:flex-1 max-md:px-2">
            <Gauge className="h-4 w-4 max-md:hidden" />
            {t('Global')}
          </TabsTrigger>
          <TabsTrigger value="compagnie" data-tour="mon-tab-compagnie" className="gap-2 max-md:flex-1 max-md:px-2">
            <Building2 className="h-4 w-4 max-md:hidden" />
            {t('Par compagnie')}
          </TabsTrigger>
          <TabsTrigger value="user" data-tour="mon-tab-user" className="gap-2 max-md:flex-1 max-md:px-2">
            <Users className="h-4 w-4 max-md:hidden" />
            {t('Par utilisateur')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="global" className="space-y-6">
          {loading ? (
            <div aria-busy="true" className="paper space-y-3 p-5">
              {Array.from({ length: STEP_KEYS.length }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <GlobalView
              counts={globalCounts}
              horsDelaiCounts={globalHorsDelaiCounts}
              realiseAllTimeCounts={globalRealiseAllTime}
              totalDossiers={totalDossiersInScope}
              periodLabel={periodLabel}
              cycleTimes={cycleTimes}
              loading={loading}
              onSelectStep={openDrawer}
            />
          )}
        </TabsContent>

        <TabsContent value="compagnie" className="space-y-6">
          <CompagnieView rows={perCompagnie} loading={loading} periodLabel={periodLabel} />
        </TabsContent>

        <TabsContent value="user" className="space-y-6">
          <div data-tour="mon-user-filtres" className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <label className="t-label">{t('Rôle')}</label>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="h-10 w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ROLE_FILTER_ALL}>{t('Tous les rôles')}</SelectItem>
                  {roleOptions.map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="t-label">{t('Utilisateur')}</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t('Rechercher un utilisateur…')}
                  className="h-10 w-64 pl-8"
                />
              </div>
            </div>
          </div>
          <UserView rows={filteredPerUser} loading={loading} userLookup={userLookup} periodLabel={periodLabel} />
        </TabsContent>
      </Tabs>
      )}

      <DossierDrawer
        open={selectedStep != null}
        onOpenChange={(v) => !v && setSelectedStep(null)}
        step={selectedStep}
        mode={selectedStepMode}
        rows={drawerRows}
        userLookup={userLookup}
      />
    </div>
  );
}

function GlobalView({
  counts,
  horsDelaiCounts,
  realiseAllTimeCounts,
  totalDossiers,
  periodLabel,
  cycleTimes,
  loading,
  onSelectStep,
}: {
  counts: Record<StepKey, number>;
  horsDelaiCounts: Record<StepKey, number>;
  realiseAllTimeCounts: Record<StepKey, number>;
  totalDossiers: number;
  periodLabel: string;
  cycleTimes: CycleTimeRow[];
  loading: boolean;
  onSelectStep: (step: StepKey, mode: DrawerMode) => void;
}) {
  const t = useT();
  const medianOf = new Map(cycleTimes.map((r) => [r.key, r.medianHours] as const));
  const total = cycleTimes.find((r) => r.key === 'total');
  const scale = Math.max(1, ...STEP_KEYS.map((k) => (counts[k] ?? 0) + (horsDelaiCounts[k] ?? 0)));

  if (totalDossiers === 0 && !loading) {
    return (
      <EmptyState
        icon={<Activity />}
        title={t('Aucun dossier dans votre périmètre')}
        description={t("Aucune compagnie assignée n'a de dossiers à analyser.")}
      />
    );
  }

  /* ONE table, one row per step (redesign 2026-12-18) — it replaces the ten
     step cards (3 bars each), « Volume par étape » (the same numbers again)
     and « Délais par étape » (now the last column). A step where more files
     ran late than on time gets its name in red: the eye goes there first.
     Every number opens the dossiers behind it. */
  const num = (value: number, mode: DrawerMode, step: StepKey, className?: string) =>
    value > 0 ? (
      <button
        type="button"
        onClick={() => onSelectStep(step, mode)}
        className={cn('rounded px-1 font-semibold tabular-nums hover:bg-surface-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      >
        {value}
      </button>
    ) : (
      <span className="px-1 tabular-nums text-ink-4">0</span>
    );

  return (
    <Card className="overflow-hidden" data-tour="mon-kpis">
      <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-4">
        <h2 className="t-heading">{t('Étapes')}</h2>
        <p className="t-caption">{periodLabel} · {t('cliquez un nombre pour voir les dossiers')}</p>
      </div>
      <Table data-tour="mon-chart">
        <TableHeader>
          <TableRow>
            <TableHead>{t('Étape')}</TableHead>
            <TableHead className="w-[34%]">{t('En délai / hors délai')}</TableHead>
            <TableHead className="text-right">{t('En délai')}</TableHead>
            <TableHead className="text-right">{t('Hors délai')}</TableHead>
            <TableHead className="text-right" title={t('Non réalisé à ce jour (hors période)')}>{t('En attente')}</TableHead>
            <TableHead className="text-right" title={t('Heures ouvrées entre le déclencheur et la réalisation')}>{t('Médiane')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {STEP_KEYS.map((key, idx) => {
            const ok = counts[key] ?? 0;
            const late = STAGE_HAS_SLA[key] ? horsDelaiCounts[key] ?? 0 : 0;
            const pending = key === 'creation' ? null : Math.max(totalDossiers - (realiseAllTimeCounts[key] ?? 0), 0);
            const hot = late > ok && late > 0;
            const med = medianOf.get(key);
            return (
              <TableRow key={key} className="hover:bg-transparent">
                <TableCell className="py-2">
                  <span className="flex items-center gap-2">
                    <span className="w-4 text-right text-[11px] tabular-nums text-ink-4">{idx + 1}</span>
                    <span className={cn('font-medium', hot ? 'text-status-danger-fg' : 'text-ink')}>{t(STEP_LABELS[key])}</span>
                  </span>
                </TableCell>
                <TableCell className="py-2">
                  <span className="flex h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden>
                    <span className="h-full bg-chart-1" style={{ width: `${(ok / scale) * 100}%` }} />
                    {late > 0 && <span className="ml-0.5 h-full bg-status-danger-fg" style={{ width: `${(late / scale) * 100}%` }} />}
                  </span>
                </TableCell>
                <TableCell className="py-2 text-right">{num(ok, 'realise', key, 'text-ink')}</TableCell>
                <TableCell className="py-2 text-right">
                  {STAGE_HAS_SLA[key] ? num(late, 'horsDelai', key, 'text-status-danger-fg') : <span className="text-ink-4">—</span>}
                </TableCell>
                <TableCell className="py-2 text-right">{pending == null ? <span className="text-ink-4">—</span> : num(pending, 'nonRealise', key, 'text-ink-2')}</TableCell>
                <TableCell className="py-2 text-right tabular-nums text-ink-2">{med == null ? <span className="text-ink-4">—</span> : formatBusinessHours(med)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {total?.medianHours != null && (
        <p className="t-caption border-t border-hairline px-5 py-2.5">
          {t('Total création → rapport')} : <span className="font-semibold text-ink">{formatBusinessHours(total.medianHours)}</span> {t('en médiane')} · {total.n} {t('dossiers')}
        </p>
      )}
    </Card>
  );
}

/**
 * Page summary on ONE line (redesign 2026-12-18) — the same four figures the
 * big tiles carried: traités · respect des délais · en attente · en retard.
 */
function HeadlineRow({
  headline,
  periodLabel,
}: {
  headline: Headline;
  periodLabel: string;
}) {
  const t = useT();
  const sep = <span className="text-ink-4" aria-hidden>·</span>;
  return (
    <p className="-mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[14px] text-ink-2">
      <span><b className="text-[16px] font-semibold tabular-nums text-ink">{headline.traites}</b> {t('traités')}</span>
      {sep}
      <span title={t('Assignations chiffrage · terrain · création, 24 h ouvrées')}>
        <b className="text-[16px] font-semibold tabular-nums text-ink">{headline.respectPct == null ? '—' : `${headline.respectPct} %`}</b> {t('dans les délais')}
      </span>
      {sep}
      <span><b className="text-[16px] font-semibold tabular-nums text-ink">{headline.enAttente}</b> {t('en attente')}</span>
      {sep}
      <span>
        <b className={cn('text-[16px] font-semibold tabular-nums', headline.enRetard > 0 ? 'text-status-danger-fg' : 'text-ink')}>{headline.enRetard}</b>{' '}
        {t("en retard aujourd'hui")}
      </span>
      <span className="t-caption ml-1">{periodLabel}</span>
    </p>
  );
}

/**
 * Step cell shared by both tables: on-time count + late count on a second line.
 * Numbers right-aligned with their headers (Polaris / Carbon data tables); the
 * amber "+n" is the only colour in the cell — no heat-map competing with it.
 */
function StepCell({
  value,
  late,
  emphasis,
}: {
  value: number;
  late: number;
  emphasis?: boolean;
}) {
  return (
    <TableCell className={cn('text-right', emphasis && 'font-semibold')} style={tabular}>
      <div>{value || <span className="font-normal text-ink-4">—</span>}</div>
      {late > 0 && (
        <div className="text-[11px] font-normal text-status-warning-fg tabular-nums">+{late} hors délai</div>
      )}
    </TableCell>
  );
}

function CompagnieView({
  rows,
  loading,
  periodLabel,
}: {
  rows: GroupMeasures[];
  loading: boolean;
  periodLabel: string;
}) {
  const t = useT();
  const isPhone = useIsPhone();
  // Phone column set: identifier + the two decision figures + the first step
  // (research §2: identifier + ≤ 3 figures by default, rest in the sheet).
  const allCols = useMemo(
    () => [
      { key: 'respect', label: 'Respect' },
      { key: 'enAttente', label: 'En attente' },
      ...STEP_KEYS.map((k) => ({ key: k as string, label: STEP_LABELS_SHORT[k] })),
    ],
    [],
  );
  const phoneDefaults = useMemo(() => allCols.slice(0, 3).map((c) => c.key), [allCols]);
  const [phoneCols, setPhoneCols] = useState<string[]>(phoneDefaults);
  const shown = (key: string) => !isPhone || phoneCols.includes(key);

  if (loading) return <TablePaperSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Building2 />}
        title={t('Aucune compagnie à afficher')}
        description={t("Aucun dossier n'est rattaché à une compagnie dans votre périmètre.")}
      />
    );
  }

  return (
    <Card data-tour="mon-compagnie-table">
      <CardHeader className="max-md:flex-row max-md:items-start max-md:justify-between max-md:gap-3 max-md:space-y-0 max-md:p-4">
        <div className="min-w-0">
          <CardTitle>{t('Répartition par compagnie')}</CardTitle>
          <p className="t-caption">Étapes franchies en délai · {periodLabel}</p>
        </div>
        <PhoneColumnsControl columns={allCols} visible={phoneCols} onChange={setPhoneCols} defaults={phoneDefaults} />
      </CardHeader>
      <CardContent className="p-0">
        {/* 24 px right-edge fade that disappears at the scroll end; the region
            still cuts the last column mid-word (the honest overflow signal). */}
        <ScrollFade>
        <Table regionLabel={t('Répartition par compagnie')}>
          <TableHeader>
            <TableRow>
              <TableHead className={cn(STICKY_HEAD, 'max-md:min-w-[8rem]')}>{t('Compagnie')}</TableHead>
              {STEP_KEYS.filter((key) => shown(key)).map((key) => (
                <TableHead key={key} className="text-right">
                  {t(STEP_LABELS_SHORT[key])}
                </TableHead>
              ))}
              {shown('respect') && (
                <TableHead className="text-right" title={`${t('Part des assignations à temps')} · ${periodLabel}`}>
                  {t('Respect')}
                </TableHead>
              )}
              {shown('enAttente') && (
                <TableHead className="text-right" title={t('Dossiers sans note d’honoraire · à ce jour')}>
                  {t('En attente')}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.group}>
                {/* Real insurer names pass through t() unchanged (unknown key
                    → itself); this only localizes the « — non précisé — »
                    bucket label. */}
                <TableCell className={cn(STICKY_CELL, 'max-md:min-w-[8rem]')}>{t(r.group)}</TableCell>
                {STEP_KEYS.filter((key) => shown(key)).map((key) => (
                  <StepCell key={key} value={r.enDelai[key]} late={r.horsDelai[key]} emphasis />
                ))}
                {shown('respect') && (
                  <TableCell className="text-right font-semibold" style={tabular}>
                    {r.respectPct == null ? <span className="font-normal text-ink-4">—</span> : `${r.respectPct} %`}
                  </TableCell>
                )}
                {shown('enAttente') && (
                  <TableCell className="text-right" style={tabular}>
                    {r.enAttente || <span className="text-ink-4">—</span>}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </ScrollFade>
      </CardContent>
    </Card>
  );
}

function UserView({
  rows,
  loading,
  userLookup,
  periodLabel,
}: {
  rows: UserRow[];
  loading: boolean;
  userLookup: UserLookup;
  periodLabel: string;
}) {
  const t = useT();
  const isPhone = useIsPhone();
  const allCols = useMemo(
    () => [
      { key: 'total', label: 'Total' },
      { key: 'respect', label: 'Respect' },
      { key: 'ouverts', label: 'Ouverts (touchés)' },
      ...STEP_KEYS.map((k) => ({ key: k as string, label: STEP_LABELS_SHORT[k] })),
    ],
    [],
  );
  const phoneDefaults = useMemo(() => allCols.slice(0, 3).map((c) => c.key), [allCols]);
  const [phoneCols, setPhoneCols] = useState<string[]>(phoneDefaults);
  const shown = (key: string) => !isPhone || phoneCols.includes(key);

  if (loading) return <TablePaperSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Users />}
        title={t('Aucune activité utilisateur')}
        description={t("Aucun utilisateur n'a réalisé d'étape dans la plage sélectionnée.")}
      />
    );
  }

  return (
    <Card data-tour="mon-user-table">
      <CardHeader className="max-md:flex-row max-md:items-start max-md:justify-between max-md:gap-3 max-md:space-y-0 max-md:p-4">
        <div className="min-w-0">
          <CardTitle>{t('Activité par utilisateur')}</CardTitle>
          <p className="t-caption">Étapes franchies en délai · {periodLabel}</p>
        </div>
        <PhoneColumnsControl columns={allCols} visible={phoneCols} onChange={setPhoneCols} defaults={phoneDefaults} />
      </CardHeader>
      <CardContent className="p-0">
        <ScrollFade>
        <Table regionLabel={t('Activité par utilisateur')}>
          <TableHeader>
            <TableRow>
              <TableHead className={cn(STICKY_HEAD, 'min-w-[14rem] max-md:min-w-[8rem]')}>{t('Utilisateur')}</TableHead>
              {STEP_KEYS.filter((key) => shown(key)).map((key) => (
                <TableHead key={key} className="text-right">
                  {t(STEP_LABELS_SHORT[key])}
                </TableHead>
              ))}
              {shown('total') && <TableHead className="text-right">{t('Total')}</TableHead>}
              {shown('respect') && (
                <TableHead className="text-right" title={`${t('Part des assignations à temps')} · ${periodLabel}`}>
                  {t('Respect')}
                </TableHead>
              )}
              {shown('ouverts') && (
                <TableHead
                  className="text-right"
                  title={t("Dossiers ouverts sur lesquels l'utilisateur a réalisé au moins une étape")}
                >
                  {t('Ouverts (touchés)')}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const displayName = resolveUserName(r.user, userLookup);
              return (
                <TableRow key={r.user}>
                  <TableCell className={cn(STICKY_CELL, 'max-md:min-w-[8rem]')} title={displayName}>{displayName}</TableCell>
                  {STEP_KEYS.filter((key) => shown(key)).map((key) => (
                    <StepCell key={key} value={r.enDelai[key]} late={r.horsDelai[key]} />
                  ))}
                  {shown('total') && (
                    <TableCell className="text-right font-semibold" style={tabular}>
                      {r.totalEnDelai}
                    </TableCell>
                  )}
                  {shown('respect') && (
                    <TableCell className="text-right font-semibold" style={tabular}>
                      {r.respectPct == null ? <span className="font-normal text-ink-4">—</span> : `${r.respectPct} %`}
                    </TableCell>
                  )}
                  {shown('ouverts') && (
                    <TableCell
                      className="text-right"
                      style={tabular}
                      title={t("Dossiers ouverts sur lesquels l'utilisateur a réalisé au moins une étape")}
                    >
                      {r.ouverts || <span className="text-ink-4">—</span>}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </ScrollFade>
      </CardContent>
    </Card>
  );
}

/** Paper-shaped table placeholder (tonal, no border) used while a tab loads. */
function TablePaperSkeleton() {
  return (
    <div className="paper p-5" aria-busy="true">
      <Skeleton className="mb-4 h-4 w-44" />
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
