'use client';

import { PageHeader } from '@/components/layout/page-header';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { collection, query, orderBy, doc, updateDoc, getDocFromServer } from 'firebase/firestore';
import { onSnapshot } from '@/lib/firestore-logged';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { useFirestore } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, STICKY_HEAD, STICKY_CELL, EmptyCell,
} from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Calculator, MessageSquare, Search } from 'lucide-react';
import { DeadlineBar } from '@/components/deadline-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { SkeletonRow } from '@/components/ui/skeleton';
import { DateRangeFilter } from '@/components/date-range-filter';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { format, isTomorrow } from 'date-fns';
import { DossierFilterChips } from '@/components/dossiers/dossier-kpi-strip';
import { StatusChip } from '@/components/ui/status-chip';
import { cn } from '@/lib/utils';
import { dateFnsLocale, useT, t as tGlobal } from '@/i18n';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useChiffreurs } from '@/hooks/use-chiffreurs';
import { useAssignableChiffreurs } from '@/hooks/use-assignable-chiffreurs';
import { doesTeamWork } from '@/lib/role-access';
import { compagnieKey } from '@/lib/compagnie-name';
import { useKnownCompagnies } from '@/hooks/use-known-compagnies';
import { isChiffrageUnowned } from '@/lib/chiffreur-identity';
import { useListenerEpoch } from '@/hooks/use-listener-epoch';
import { usePersistedFilters } from '@/hooks/use-persisted-filters';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { SortableHeader, type SortDirection } from '@/components/ui/sortable-header';
import { useChiffreurWorkload } from '@/hooks/use-workload-counts';
import { REFORME_TYPES, normalizeReformeType } from '@/components/chiffreurs/reforme-dialog';
import { addBusinessHours, businessHoursBetween, formatBusinessLateness } from '@/lib/business-days';
import { useHolidays } from '@/hooks/use-holidays';
import { titleForRoute } from '@/lib/nav-groups';
import { saveQueueOrder } from '@/lib/queue-session';
import { SlidingThumb } from '@/components/ui/sliding-thumb';
import ObservationHistorySheet from '@/app/(app)/dossiers/observation-history-sheet';
import { QueuePeekSheet, type QueuePeekData } from '@/components/chiffrage/queue-peek-sheet';
import { useChiffrageTabs } from '@/hooks/use-chiffrage-tabs';
// Mobile pass 2026-09-06 (mobile-synthesis §4): below md the 9-column queue
// becomes a `RecordList` grouped by the SAME urgency bands, with 40 px sticky
// band headers; the toolbar's selects move into the « Filtres » sheet and the
// Délai header sort into a « Trier » sheet.
import { useIsPhone } from '@/hooks/use-viewport-class';
import { FilterSheet, FilterSection, FilterSelect, type AppliedChip } from '@/components/ui/filter-sheet';
import { SortSheet } from '@/components/ui/sort-sheet';
// Mobile redesign 2026-09-14 (Phone.dc.html « chiffrage »): the phone list is
// a column of RecordCards under « À traiter | Tous » pills; search, sort and
// filters live in the top bar. Painted by phone-chiffrage-queue.tsx.
import { PhoneChiffrageQueue, type PhoneQueueItem } from './phone-chiffrage-queue';

interface ChiffrageItem {
  id: string;
  dossierId: string;
  dossierNom: string;
  assignedChiffreurId?: string;
  assignedChiffreurNom: string;
  status: string;
  files: any[];
  createdAt: any;
  sentByNom?: string;
  sentByEmail?: string;
  completedAt?: any;
}

const DEADLINE_HOURS = 24;
// A2 — warning chip once ≤ 6 business hours remain (chiffrage-redesign-spec).
const WARNING_HOURS = 6;

const HOTKEY_GROUP = 'File de chiffrage';

// Redesign 2026-12-18 — no more urgency bands: ONE list sorted by deadline,
// each row carrying its own « Échéance » label, and the bands' counts turned
// into filter chips above the table (owner: « no more grouping by on time or
// à venir or for today »).
type BandName = 'En retard' | "Aujourd'hui" | 'À venir' | 'Terminés';
type EcheanceFilter = 'toutes' | 'retard' | 'aujourdhui' | 'avenir';
const FILTER_BAND: Record<Exclude<EcheanceFilter, 'toutes'>, BandName> = {
  retard: 'En retard',
  aujourdhui: "Aujourd'hui",
  avenir: 'À venir',
};

interface QueueEntry {
  item: ChiffrageItem;
  completed: Date | null;
  overdue: boolean;
  elapsedHours: number;
  remainingHours: number;
  /** The 24 h business-hours deadline (null when the assignment has no date). */
  end: Date | null;
  band: BandName;
}

type RenderRow = { kind: 'item'; entry: QueueEntry; idx: number };

function formatRemaining(hours: number): string {
  if (hours >= 1) return `${Math.floor(hours)} ${tGlobal('h restantes')}`;
  return `${Math.max(1, Math.round(hours * 60))} ${tGlobal('min restantes')}`;
}

// A6 — case/diacritic-insensitive search normalization.
function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
/** Letters and digits only, accent- and case-insensitive — for name matching. */
function compactName(s: string): string {
  return normalize(s).replace(/[^a-z0-9]/g, '');
}

export default function AssignationsChiffragePage() {
  const t = useT();
  const db = useFirestore();
  const router = useRouter();
  const { profile } = useCurrentUser();
  const { chiffreurs: chiffreurDirectory } = useChiffreurs();
  // The active chiffreur ACCOUNTS: a chiffrage none of them owns is shown to
  // every chiffreur (see isChiffrageUnowned).
  const { chiffreurs: chiffreurAccounts, loading: chiffreurAccountsLoading } = useAssignableChiffreurs();
  const { openTab } = useChiffrageTabs();
  const chiffreurWorkload = useChiffreurWorkload();
  const [allChiffrages, setAllChiffrages] = useState<ChiffrageItem[]>([]);
  const [dossierStatuts, setDossierStatuts] = useState<Record<string, string>>({});
  const [dossierObs, setDossierObs] = useState<Record<string, { text: string; count: number }>>({});
  const [dossierReformeTypes, setDossierReformeTypes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  // Default = most urgent first (addendum ter A, Pencil & Paper: a queue's
  // default order is "entries most needing action" — under the 24 h deadline
  // that is deadline ascending, so yesterday's nearly-expired dossiers sit on
  // top, not under today's fresh ones). Cycling the Délai header to null
  // restores the old today-first/newest order.
  const [deadlineSort, setDeadlineSort] = useState<SortDirection>('asc');
  const [obsHistoryDossier, setObsHistoryDossier] = useState<{ id: string; refExpert?: string } | null>(null);
  const filterDefaults = { q: '', dateFrom: '', dateTo: '', compagnieFilter: 'Toutes', chiffreurFilter: 'Tous', typeReformeFilter: 'Tous' };
  const [filters, setFilters, clearFilter] = usePersistedFilters('assignations-chiffrage', filterDefaults);
  const { q, dateFrom, dateTo, compagnieFilter, chiffreurFilter, typeReformeFilter } = filters;
  // « À traiter / Tous » scope — deliberately NOT persisted: the queue always
  // reopens on what still needs the chiffreur (its default working set).
  const [queueScope, setQueueScope] = useState<'a-traiter' | 'tous'>('a-traiter');

  // Listen to chiffrages. A failed listener used to leave an EMPTY queue with
  // no message — to the chiffreur, « nothing was sent to me » (owner report
  // 2026-09-24). It now re-subscribes after a token refusal, and says so if
  // the list really cannot be loaded.
  const { epoch: listenEpoch, onDenied } = useListenerEpoch();
  const [listenError, setListenError] = useState<string | null>(null);
  useEffect(() => {
    if (!db) return;
    const qy = query(collection(db, 'chiffrages'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(qy, (snap) => {
      setAllChiffrages(snap.docs.map(d => ({ id: d.id, ...d.data() } as ChiffrageItem)).filter(c => c.files && c.files.length > 0));
      setListenError(null);
      setLoading(false);
    }, (err) => {
      console.error('[assignations-chiffrage] listener failed:', err);
      if (err.code === 'permission-denied' && onDenied()) return;
      setListenError(err.message);
      setLoading(false);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, listenEpoch]);

  // A chiffreur sees the chiffrages assigned to them. The assignment stores a
  // `chiffreurs/{id}` (not an auth uid) plus a display name, so we resolve
  // « me » through the chiffreurs directory by login email first, then by
  // accent/case-insensitive name — an exact `nom` string equality was the only
  // link before, and one renamed account emptied the whole queue silently.
  // « Me » in the chiffreurs directory: by stored uid, then login e-mail,
  // then name compared on letters and digits only (« Chiffreur 1 » ≡
  // « chiffreur1 »). The directory entry gets my uid written back the first
  // time, so every later chiffrage is keyed on it (QA bug 029/030).
  const myUid = profile?.uid || '';
  const myEmail = (profile?.email || '').toLowerCase().trim();
  const myName = compactName(profile?.nom || '');
  const myFullName = compactName(`${profile?.prenom || ''} ${profile?.nom || ''}`);
  // The Responsable des chiffreurs chiffre too (owner ruling 2026-10-14):
  // their directory entry is found and linked the same way; they keep the
  // whole queue (their own chiffrages: the « Chiffreur » filter).
  const doesChiffrage = doesTeamWork(profile, 'Chiffreur');
  const myDirectoryIds = useMemo(() => {
    if (!doesChiffrage) return new Set<string>();
    return new Set(
      chiffreurDirectory
        .filter(c =>
          (myUid && c.uid === myUid) ||
          (myEmail && (c.email || '').toLowerCase().trim() === myEmail) ||
          (myName && [myName, myFullName].includes(compactName(c.nom || ''))),
        )
        .map(c => c.id),
    );
  }, [chiffreurDirectory, doesChiffrage, myUid, myEmail, myName, myFullName]);
  useEffect(() => {
    if (!db || !doesChiffrage || !myUid) return;
    const unlinked = chiffreurDirectory.filter(c => myDirectoryIds.has(c.id) && !c.uid);
    unlinked.forEach(c => {
      updateDoc(doc(db, 'chiffreurs', c.id), { uid: myUid }).catch(err =>
        console.warn('[assignations-chiffrage] could not link the chiffreur directory entry:', err),
      );
    });
  }, [db, doesChiffrage, myUid, chiffreurDirectory, myDirectoryIds]);
  // Live Réf. expert per dossier (QA bug Chiffreur 001): the chiffrage keeps
  // the reference copied at send time — or, before the fix, the raw Firestore
  // id when the dossier had none — and a later correction never reached it.
  const [dossierRefs, setDossierRefs] = useState<Record<string, string>>({});
  // Dossiers the server says no longer exist. Their chiffrages are leftovers
  // of a deletion whose cleanup did not finish (the six « EXP-2026-003 » rows,
  // owner report 2026-09-25): hidden from everyone.
  const [missingDossierIds, setMissingDossierIds] = useState<ReadonlySet<string>>(() => new Set());
  const roleChiffrages = useMemo(() => {
    const live = allChiffrages.map((c) => {
      const ref = dossierRefs[c.dossierId];
      const stale = !c.dossierNom || c.dossierNom === c.dossierId;
      if (ref && ref !== c.dossierNom) return { ...c, dossierNom: ref };
      if (!ref && stale && c.dossierNom) return { ...c, dossierNom: '' };
      return c;
    });
    if (profile?.role !== 'Chiffreur') return live;
    return live.filter(c =>
      (myUid && (c as any).assignedChiffreurUid === myUid) ||
      (c.assignedChiffreurId && myDirectoryIds.has(c.assignedChiffreurId)) ||
      (myEmail && ((c as any).assignedChiffreurEmail || '').toLowerCase().trim() === myEmail) ||
      (myName && [myName, myFullName].includes(compactName(c.assignedChiffreurNom || ''))) ||
      // Assigned to no current chiffreur (deleted account, « test2 »): in
      // nobody's queue otherwise. Decided once the accounts have loaded, so
      // the list never flashes the whole collection.
      (!chiffreurAccountsLoading && isChiffrageUnowned(c as any, chiffreurAccounts)),
    );
  }, [allChiffrages, dossierRefs, myDirectoryIds, profile?.role, myUid, myEmail, myName, myFullName, chiffreurAccounts, chiffreurAccountsLoading]);
  const chiffrages = useMemo(
    () => roleChiffrages.filter(c => !!c.dossierId && !missingDossierIds.has(c.dossierId)),
    [roleChiffrages, missingDossierIds],
  );

  // Listen to dossier statuts + compagnies + natures for all referenced dossierIds
  const [dossierCompagnies, setDossierCompagnies] = useState<Record<string, string>>({});
  const [dossierNatures, setDossierNatures] = useState<Record<string, string>>({});
  const [dossierAssure, setDossierAssure] = useState<Record<string, any>>({});
  const [dossierMatricule, setDossierMatricule] = useState<Record<string, string>>({});
  const dossierIds = useMemo(() => [...new Set(roleChiffrages.map(c => c.dossierId).filter(Boolean))], [roleChiffrages]);

  useEffect(() => {
    if (!db || dossierIds.length === 0) return;
    let disposed = false;
    const unsubs = dossierIds.map(did =>
      onSnapshot(doc(db, 'dossiers', did), (snap) => {
        // Only the server can say a dossier is gone — a cold cache says the
        // same of a dossier it simply has not loaded yet. Even a server
        // « absent » is asked once more before the row is hidden, and the row
        // comes back as soon as the dossier is seen again: one transient
        // answer used to hide a live, untreated chiffrage from the chiffreur
        // for the rest of the session (QA Chiffreur 002).
        if (!snap.exists() && !snap.metadata.fromCache) {
          getDocFromServer(doc(db, 'dossiers', did))
            .then((fresh) => {
              if (disposed || fresh.exists()) return;
              setMissingDossierIds(prev => (prev.has(did) ? prev : new Set(prev).add(did)));
            })
            .catch((err) => console.warn('[assignations-chiffrage] dossier re-check failed, row kept:', did, err));
        }
        if (snap.exists()) {
          setMissingDossierIds(prev => {
            if (!prev.has(did)) return prev;
            const next = new Set(prev);
            next.delete(did);
            return next;
          });
          const data = snap.data();
          setDossierStatuts(prev => ({ ...prev, [did]: data.statut || 'Nouveau' }));
          setDossierCompagnies(prev => ({ ...prev, [did]: data.compagnie || '' }));
          setDossierNatures(prev => ({ ...prev, [did]: data.nature || '' }));
          setDossierReformeTypes(prev => ({ ...prev, [did]: data.reforme?.typeReforme || '' }));
          setDossierAssure(prev => ({ ...prev, [did]: data.assure }));
          setDossierMatricule(prev => ({ ...prev, [did]: data.matricule || data.vehicule?.immatriculation || '' }));
          setDossierRefs(prev => (prev[did] === String(data.refExpert || '').trim() ? prev : { ...prev, [did]: String(data.refExpert || '').trim() }));
        }
      })
    );
    return () => {
      disposed = true;
      unsubs.forEach(u => u());
    };
  }, [db, dossierIds.join(',')]);

  // Listen to observations subcollection per dossier (latest text + count)
  useEffect(() => {
    if (!db || dossierIds.length === 0) return;
    const unsubs = dossierIds.map(did =>
      onSnapshot(
        query(collection(db, 'dossiers', did, 'observations'), orderBy('createdAt', 'desc')),
        (snap) => {
          const text = (snap.docs[0]?.data().text as string) || '';
          setDossierObs(prev => ({ ...prev, [did]: { text, count: snap.size } }));
        }
      )
    );
    return () => unsubs.forEach(u => u());
  }, [db, dossierIds.join(',')]);

  // Compagnie filter: EVERY compagnie of the list, even at 0 chiffrage
  // (owner 2026-10-15), plus any other one a dossier carries; one entry per
  // compagnie whatever its spelling (« ALLIANZ » counts under « Allianz »).
  const knownCompagnies = useKnownCompagnies();
  const compagnieOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const n of knownCompagnies ?? []) if (compagnieKey(n) && !names.has(compagnieKey(n))) names.set(compagnieKey(n), n);
    const counts = new Map<string, number>();
    chiffrages.forEach(c => {
      const comp = dossierCompagnies[c.dossierId] || '';
      const key = compagnieKey(comp);
      if (!key) return;
      if (!names.has(key)) names.set(key, comp.trim());
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(names.entries())
      .map(([key, name]) => [name, counts.get(key) || 0] as [string, number])
      .sort(([a], [b]) => a.localeCompare(b, 'fr'));
  }, [chiffrages, dossierCompagnies, knownCompagnies]);

  // Chiffreur filter counts. We group for DISPLAY by name (what the user
  // picks in the dropdown) but compute counts from the shared "open chiffrage"
  // workload keyed by chiffreur id — so these numbers always match the ones
  // shown in the "Envoyer vers chiffrage" modal's chiffreur dropdown.
  // See src/lib/chiffreur-workload.ts for the single source of truth.
  const chiffreurOptions = useMemo(() => {
    const namesById: Record<string, string> = {};
    chiffrages.forEach(c => {
      const id = c.assignedChiffreurId;
      const name = c.assignedChiffreurNom?.trim();
      if (id && name && !namesById[id]) namesById[id] = name;
    });
    const byName: Record<string, number> = {};
    Object.entries(namesById).forEach(([id, name]) => {
      const n = chiffreurWorkload[id] || 0;
      byName[name] = (byName[name] || 0) + n;
    });
    return Object.entries(byName)
      .filter(([, count]) => count > 0)
      .sort(([a], [b]) => a.localeCompare(b));
  }, [chiffrages, chiffreurWorkload]);

  const isToday = (ts: any) => {
    if (!ts) return false;
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const now = new Date();
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  };

  const holidays = useHolidays();

  const toDate = (ts: any): Date | null => {
    if (!ts) return null;
    return ts.toDate ? ts.toDate() : new Date(ts);
  };

  const formatDate = (ts: any) => {
    const date = toDate(ts);
    if (!date) return null;
    try { return format(date, "d MMM yyyy 'à' HH:mm", { locale: dateFnsLocale() }); }
    catch { return null; }
  };

  const renderAssure = (assure: any): string | null => {
    if (!assure) return null;
    if (typeof assure === 'string') return assure;
    return `${assure.nom || ''} ${assure.prenom || ''}`.trim() || null;
  };

  // Pure in the filter object so the phone « Filtres » sheet can price a
  // PENDING state (« Afficher 12 chiffrages ») without applying it.
  const applyQueueFilters = useCallback((list: ChiffrageItem[], f: typeof filterDefaults) => {
    let results = [...list];
    // A6 — search from the 2nd character across réf · assuré · plaque · chiffreur.
    const qNorm = normalize(f.q.trim());
    if (qNorm.length >= 2) {
      results = results.filter(c => {
        const hay = [
          c.dossierNom || '',
          renderAssure(dossierAssure[c.dossierId]) || '',
          dossierMatricule[c.dossierId] || '',
          c.assignedChiffreurNom || '',
        ];
        return hay.some(h => h && normalize(h).includes(qNorm));
      });
    }
    if (f.compagnieFilter !== 'Toutes') {
      results = results.filter(c => compagnieKey(dossierCompagnies[c.dossierId]) === compagnieKey(f.compagnieFilter));
    }
    if (f.chiffreurFilter !== 'Tous') {
      results = results.filter(c => c.assignedChiffreurNom?.trim() === f.chiffreurFilter);
    }
    if (f.typeReformeFilter !== 'Tous') {
      results = results.filter(c => normalizeReformeType(dossierReformeTypes[c.dossierId]) === f.typeReformeFilter);
    }
    if (f.dateFrom) {
      const from = new Date(f.dateFrom);
      results = results.filter(c => {
        if (!c.createdAt) return false;
        const date = c.createdAt.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
        return date >= from;
      });
    }
    if (f.dateTo) {
      const to = new Date(f.dateTo);
      to.setHours(23, 59, 59, 999);
      results = results.filter(c => {
        if (!c.createdAt) return false;
        const date = c.createdAt.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
        return date <= to;
      });
    }
    return results;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dossierCompagnies, dossierReformeTypes, dossierAssure, dossierMatricule]);

  const filteredChiffrages = useMemo(() => {
    const results = applyQueueFilters(chiffrages, filters);
    if (deadlineSort) {
      // Sort by deadline end time (createdAt + 24h). Ascending = most urgent first.
      const DEADLINE_MS = DEADLINE_HOURS * 3600 * 1000;
      results.sort((a, b) => {
        const aCreated = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : null);
        const bCreated = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : null);
        const aEnd = aCreated === null ? (deadlineSort === 'asc' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY) : aCreated + DEADLINE_MS;
        const bEnd = bCreated === null ? (deadlineSort === 'asc' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY) : bCreated + DEADLINE_MS;
        return deadlineSort === 'asc' ? aEnd - bEnd : bEnd - aEnd;
      });
    } else {
      // Default: today's items first, then by createdAt desc
      results.sort((a, b) => {
        const aToday = isToday(a.createdAt) ? 1 : 0;
        const bToday = isToday(b.createdAt) ? 1 : 0;
        if (aToday !== bToday) return bToday - aToday;
        const aDate = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime();
        const bDate = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime();
        return bDate - aDate;
      });
    }
    return results;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyQueueFilters, chiffrages, q, compagnieFilter, chiffreurFilter, typeReformeFilter, dateFrom, dateTo, deadlineSort]);

  // « À traiter / Tous » scope. « À traiter » = still needing the chiffreur's
  // action, i.e. no completedAt — the exact signal that otherwise sends an
  // entry to the « Terminés » band. Counts are computed on the filtered (but
  // unscoped) list so each figure matches what its segment would display.
  const nbATraiter = useMemo(
    () => filteredChiffrages.filter(c => !c.completedAt).length,
    [filteredChiffrages],
  );
  const scopedChiffrages = useMemo(
    () => (queueScope === 'a-traiter' ? filteredChiffrages.filter(c => !c.completedAt) : filteredChiffrages),
    [filteredChiffrages, queueScope],
  );

  // « Échéance » filter chips (they replace the old band headers).
  const [echeanceFilter, setEcheanceFilter] = useState<EcheanceFilter>('toutes');

  const { renderRows, flatEntries, orderedIds, completedIds, nbRetard, nbAujourdhui, nbAVenir } = useMemo(() => {
    const now = new Date();
    const entries: QueueEntry[] = scopedChiffrages.map((c) => {
      const created = toDate(c.createdAt);
      const completed = toDate(c.completedAt);
      // Business-hours deadline: weekends + Moroccan holidays don't count.
      const elapsedHours = created ? businessHoursBetween(created, now, holidays) : 0;
      const overdue = !!created && elapsedHours >= DEADLINE_HOURS;
      const remainingHours = Math.max(0, DEADLINE_HOURS - elapsedHours);
      const end = created ? addBusinessHours(created, DEADLINE_HOURS, holidays) : null;
      let band: BandName;
      if (completed) band = 'Terminés';
      else if (overdue) band = 'En retard';
      else if (end && isToday(end)) band = "Aujourd'hui";
      else band = 'À venir';
      return { item: c, completed, overdue, elapsedHours, remainingHours, end, band };
    });

    // Chip counts — taken BEFORE the échéance filter so each chip always says
    // what clicking it would show.
    const retard = entries.filter(e => e.band === 'En retard').length;
    const today = entries.filter(e => e.band === "Aujourd'hui").length;
    const later = entries.filter(e => e.band === 'À venir').length;

    // Under the default deadline-asc order the finished ones go last (they
    // no longer have a deadline to meet); any other sort stays as sorted.
    const ordered = deadlineSort === 'asc'
      ? [...entries.filter(e => !e.completed), ...entries.filter(e => e.completed)]
      : entries;
    const visible = echeanceFilter === 'toutes' ? ordered : ordered.filter(e => e.band === FILTER_BAND[echeanceFilter]);

    const rows: RenderRow[] = [];
    const flat: QueueEntry[] = [];
    for (const entry of visible) {
      rows.push({ kind: 'item', entry, idx: flat.length });
      flat.push(entry);
    }
    return {
      renderRows: rows,
      flatEntries: flat,
      orderedIds: flat.map(e => e.item.id),
      completedIds: flat.filter(e => e.completed).map(e => e.item.id),
      nbRetard: retard,
      nbAujourdhui: today,
      nbAVenir: later,
    };
  }, [scopedChiffrages, deadlineSort, echeanceFilter, holidays]);

  // D1 — persist the rendered order (band order = render order) so the
  // detail page's Précédent / Suivant follows what the queue displayed.
  const orderKey = orderedIds.join('|');
  const completedKey = completedIds.join('|');
  useEffect(() => {
    if (loading) return;
    saveQueueOrder(orderedIds, completedIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, orderKey, completedKey]);

  // A7 — keyboard spine: roving focus over the flat visible-row list (band
  // headers skipped); same one-surface-step tint as hover, ring for the rove.
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  useEffect(() => {
    if (focusIdx !== null && focusIdx >= flatEntries.length) {
      setFocusIdx(flatEntries.length ? flatEntries.length - 1 : null);
    }
  }, [focusIdx, flatEntries.length]);
  const moveFocus = useCallback((delta: number) => {
    setFocusIdx((prev) => {
      if (flatEntries.length === 0) return null;
      if (prev === null) return delta > 0 ? 0 : flatEntries.length - 1;
      return Math.min(flatEntries.length - 1, Math.max(0, prev + delta));
    });
  }, [flatEntries.length]);
  useEffect(() => {
    if (focusIdx === null) return;
    document
      .querySelector(`[data-row-idx="${focusIdx}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [focusIdx]);
  const focusedEntry = focusIdx !== null ? flatEntries[focusIdx] : undefined;
  useEffect(() => {
    if (peekOpen && !focusedEntry) setPeekOpen(false);
  }, [peekOpen, focusedEntry]);

  const openChiffrage = useCallback((c: ChiffrageItem) => {
    openTab(c.id, c.dossierNom || `Chiffrage ${c.id.slice(0, 6)}`);
    router.push(`/assignations-chiffrage/${c.id}`);
  }, [openTab, router]);

  // Registered through the app-wide registry so the bindings appear in the
  // « ? » sheet. While the peek is open (focus trapped in the dialog), the
  // arrow/j/k bindings run with allowInInput so ↑/↓ retarget the peek (A8);
  // Échap inside the peek is Radix's own close.
  useHotkeys([
    { keys: 'arrowdown', label: t('Ligne suivante'), group: t(HOTKEY_GROUP), allowInInput: peekOpen, handler: () => moveFocus(1) },
    { keys: 'j', label: t('Ligne suivante'), group: t(HOTKEY_GROUP), allowInInput: peekOpen, handler: () => moveFocus(1) },
    { keys: 'arrowup', label: t('Ligne précédente'), group: t(HOTKEY_GROUP), allowInInput: peekOpen, handler: () => moveFocus(-1) },
    { keys: 'k', label: t('Ligne précédente'), group: t(HOTKEY_GROUP), allowInInput: peekOpen, handler: () => moveFocus(-1) },
    {
      keys: 'enter',
      label: t('Ouvrir le chiffrage en surbrillance'),
      group: t(HOTKEY_GROUP),
      enabled: !!focusedEntry,
      handler: () => { if (focusedEntry) openChiffrage(focusedEntry.item); },
    },
    {
      keys: 'space',
      label: t('Aperçu du chiffrage en surbrillance'),
      group: t(HOTKEY_GROUP),
      enabled: !!focusedEntry,
      handler: () => setPeekOpen(true),
    },
    {
      keys: 'escape',
      label: t('Quitter la surbrillance'),
      group: t(HOTKEY_GROUP),
      enabled: focusIdx !== null && !peekOpen,
      handler: () => setFocusIdx(null),
    },
  ], [moveFocus, focusedEntry, focusIdx, peekOpen, openChiffrage]);

  // A10 — auto-animate row reorders; off while loading, respects reduced motion.
  const [tbodyRef, enableAnimations] = useAutoAnimate<HTMLTableSectionElement>({ duration: 200 });
  useEffect(() => { enableAnimations(!loading); }, [loading, enableAnimations]);

  // Échéance cell — a label (what kind of deadline) over its detail (when).
  const echeanceDetail = (entry: QueueEntry): string => {
    if (entry.completed) return `${t('chiffré le')} ${format(entry.completed, 'dd/MM HH:mm')}`;
    if (entry.overdue) {
      const late = formatBusinessLateness(entry.elapsedHours - DEADLINE_HOURS);
      return late ? `${t('depuis')} ${late}` : '';
    }
    if (!entry.end) return '';
    const hour = format(entry.end, 'HH:mm');
    if (entry.band === "Aujourd'hui") return `${t('avant')} ${hour} · ${formatRemaining(entry.remainingHours)}`;
    if (isTomorrow(entry.end)) return `${t('demain')} ${hour}`;
    return format(entry.end, 'EEE dd/MM HH:mm', { locale: dateFnsLocale() });
  };
  const echeanceVariant = (entry: QueueEntry) =>
    entry.completed ? 'success' as const
      : entry.overdue ? 'danger' as const
      : entry.remainingHours <= WARNING_HOURS ? 'warning' as const
      : 'neutral' as const;
  const echeanceLabel = (entry: QueueEntry) => (entry.completed ? t('Terminé') : t(entry.band));
  const renderDelai = (entry: QueueEntry) => {
    const detail = echeanceDetail(entry);
    return (
      <div className="flex flex-col items-start gap-1">
        <Badge variant={echeanceVariant(entry)}>{echeanceLabel(entry)}</Badge>
        {detail && <span className="whitespace-nowrap text-[12px] tabular-nums text-ink-3">{detail}</span>}
      </div>
    );
  };

  // Empty table cells read « — » in ink-4 (blueprint §9: empty = — muted).
  const emptyCell = <EmptyCell />;

  const isChiffreur = profile?.role === 'Chiffreur';
  const canSeeNameFilter = profile?.role === 'Admin' || profile?.role === 'Gestionnaire';
  const showChiffreurColumn = !isChiffreur;
  // A4 — « Assigné par » demoted to the peek panel (fixation budget).
  const colCount = showChiffreurColumn ? 9 : 8;
  const hasActiveFilter =
    q.trim() !== '' || compagnieFilter !== 'Toutes' || chiffreurFilter !== 'Tous' || typeReformeFilter !== 'Tous' || !!dateFrom || !!dateTo;

  const resetFilters = () => {
    clearFilter('q');
    clearFilter('compagnieFilter');
    clearFilter('chiffreurFilter');
    clearFilter('typeReformeFilter');
    clearFilter('dateFrom');
    clearFilter('dateTo');
  };

  /* ------------------------------------------------------------------ */
  /* Phone queue — mobile-synthesis §4                                   */
  /* ------------------------------------------------------------------ */
  const isPhone = useIsPhone();
  const [phoneFiltersOpen, setPhoneFiltersOpen] = useState(false);
  const [phoneSortOpen, setPhoneSortOpen] = useState(false);
  // Stable handlers for the phone bar (usePhoneChrome keeps functions by identity).
  const phoneSearchChange = useCallback((v: string) => setFilters({ q: v }), [setFilters]);
  const phoneOpenSort = useCallback(() => setPhoneSortOpen(true), []);
  const phoneOpenFilters = useCallback(() => setPhoneFiltersOpen(true), []);
  const phoneOpenItem = useCallback(
    (c: PhoneQueueItem) => openTab(c.id, c.dossierNom || `${t('Chiffrage')} ${c.id.slice(0, 6)}`),
    [openTab, t],
  );

  const appliedFilterCount =
    (compagnieFilter !== 'Toutes' ? 1 : 0) +
    (chiffreurFilter !== 'Tous' ? 1 : 0) +
    (typeReformeFilter !== 'Tous' ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0);

  const appliedChips: AppliedChip[] = [];
  if (compagnieFilter !== 'Toutes') appliedChips.push({ key: 'compagnie', label: `${t('Compagnie :')} ${compagnieFilter}`, onRemove: () => clearFilter('compagnieFilter') });
  if (chiffreurFilter !== 'Tous') appliedChips.push({ key: 'chiffreur', label: `${t('Chiffreur :')} ${chiffreurFilter}`, onRemove: () => clearFilter('chiffreurFilter') });
  if (typeReformeFilter !== 'Tous') appliedChips.push({ key: 'reforme', label: `${t('Réforme :')} ${t(typeReformeFilter)}`, onRemove: () => clearFilter('typeReformeFilter') });
  if (dateFrom) appliedChips.push({ key: 'from', label: `${t('Du :')} ${dateFrom}`, onRemove: () => clearFilter('dateFrom') });
  if (dateTo) appliedChips.push({ key: 'to', label: `${t('Au :')} ${dateTo}`, onRemove: () => clearFilter('dateTo') });

  // The bands ARE the sort; the only real choice left is the direction of the
  // deadline order (research §5: the queue's fixed order is the sort).
  const phoneSort: 'proche' | 'lointain' = deadlineSort === 'desc' ? 'lointain' : 'proche';

  // Phone: one flat list (no group headers) — the label rides on each card.
  const phoneGroups = useMemo(
    () => (flatEntries.length ? [{ band: null, count: flatEntries.length, entries: flatEntries }] : []),
    [flatEntries],
  );

  /** The phone card's label: « En retard · 2 j 3 h », « Aujourd'hui · 16:30 », « À venir · demain 09:00 ». */
  const renderDelaiChip = (entry: QueueEntry) => {
    let detail = '';
    if (entry.overdue && !entry.completed) detail = formatBusinessLateness(entry.elapsedHours - DEADLINE_HOURS);
    else if (!entry.completed && entry.end) {
      detail = entry.band === "Aujourd'hui" ? format(entry.end, 'HH:mm')
        : isTomorrow(entry.end) ? `${t('demain')} ${format(entry.end, 'HH:mm')}`
        : format(entry.end, 'dd/MM');
    }
    return <Badge variant={echeanceVariant(entry)}>{detail ? `${echeanceLabel(entry)} · ${detail}` : echeanceLabel(entry)}</Badge>;
  };

  // A8 — peek content from data ALREADY in the page's state maps.
  const peekData: QueuePeekData | null = useMemo(() => {
    if (!focusedEntry) return null;
    const c = focusedEntry.item;
    const obs = dossierObs[c.dossierId];
    return {
      id: c.id,
      dossierRef: c.dossierNom || t('Sans réf.'),
      assure: renderAssure(dossierAssure[c.dossierId]),
      statut: dossierStatuts[c.dossierId] || 'Nouveau',
      matricule: dossierMatricule[c.dossierId] || '',
      chiffreur: c.assignedChiffreurNom || '',
      assignePar: c.sentByNom || c.sentByEmail || '',
      dateLabel: formatDate(c.createdAt),
      isToday: isToday(c.createdAt),
      delai: renderDelai(focusedEntry),
      obsText: obs?.text || '',
      obsCount: obs?.count ?? 0,
      filesCount: Array.isArray(c.files) ? c.files.length : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedEntry, dossierObs, dossierAssure, dossierStatuts, dossierMatricule]);

  return (
    <div className="space-y-6">
      {/* Page header (element-specs §1: Polaris Page ✓ — plural object title,
          count pill, filters row below; no page action — the queue's work
          happens row by row). */}
      <PageHeader
        title={titleForRoute('/assignations-chiffrage') ?? t('Assignations au chiffrage')}
        count={scopedChiffrages.length}
        filters={
          // Filter toolbar (element-specs §2: search first with a format-cue
          // placeholder, ≤ 3 promoted filters + clear-all; NN/g filter
          // categories ✓ general → specific). Labels are `t-label` sentence
          // case; the sort lives in the column header, not here.
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3 max-md:hidden">
            {/* « À traiter / Tous » scope — a value picker over the SAME list,
                so segmented control + SlidingThumb (element-specs §7; tabs are
                reserved for view switchers). Sits first: it names the working
                set the other filters then narrow. Counts = neutral pills (§11),
                computed after the other filters so the figures always match
                what each segment would show. */}
            <div className="flex flex-col gap-1">
              <span className="t-label">{t('Afficher')}</span>
              <div
                role="group"
                aria-label={t('Portée de la file')}
                data-tour="ach-scope"
                className="relative isolate flex h-9 w-fit items-center gap-0.5 rounded-md bg-surface-2 p-0.5"
              >
                <SlidingThumb className="rounded-md bg-accent shadow-rim" deps={[queueScope, nbATraiter, filteredChiffrages.length]} />
                {([['a-traiter', 'À traiter', nbATraiter], ['tous', 'Tous', filteredChiffrages.length]] as const).map(([key, label, count]) => (
                  <Button
                    key={key}
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-seg-active={queueScope === key}
                    aria-pressed={queueScope === key}
                    onClick={() => setQueueScope(key)}
                    className={cn(
                      'relative z-[1] h-8 gap-1.5 px-3 shadow-none',
                      queueScope === key && 'text-accent-foreground hover:bg-transparent hover:text-accent-foreground',
                    )}
                  >
                    {t(label)}
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-surface-3 px-1.5 text-[11px] font-medium tabular-nums text-ink-2">
                      {count}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="t-label">{t('Recherche')}</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
                <Input
                  value={q}
                  onChange={(e) => setFilters({ q: e.target.value })}
                  placeholder={t('Réf., assuré, plaque…')}
                  aria-label={t('Rechercher dans la file')}
                  data-tour="ach-search"
                  className="h-9 w-[220px] pl-8"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="t-label">{t('Compagnie')}</span>
              <Select value={compagnieFilter} onValueChange={v => setFilters({ compagnieFilter: v })}>
                <SelectTrigger className="h-9 w-[180px]" aria-label={t('Compagnie')} data-tour="ach-compagnie">
                  <SelectValue placeholder={t('Compagnie')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Toutes">{t('Toutes les compagnies')}</SelectItem>
                  {compagnieOptions.map(([name, count]) => (
                    <SelectItem key={name} value={name}>{name} ({count})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canSeeNameFilter && (
              <div className="flex flex-col gap-1">
                <span className="t-label">{t('Chiffreur')}</span>
                <Select value={chiffreurFilter} onValueChange={v => setFilters({ chiffreurFilter: v })}>
                  <SelectTrigger className="h-9 w-[180px]" aria-label={t('Chiffreur')} data-tour="ach-chiffreur">
                    <SelectValue placeholder={t('Chiffreur')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tous">{t('Tous les chiffreurs')}</SelectItem>
                    {chiffreurOptions.map(([name, count]) => (
                      <SelectItem key={name} value={name}>{name} ({count})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <span className="t-label">{t('Type de réforme')}</span>
              <Select value={typeReformeFilter} onValueChange={v => setFilters({ typeReformeFilter: v })}>
                <SelectTrigger className="h-9 w-[160px]" aria-label={t('Type de réforme')} data-tour="ach-reforme">
                  <SelectValue placeholder={t('Type de réforme')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Tous">{t('Tous les types')}</SelectItem>
                  {REFORME_TYPES.map(rt => (
                    <SelectItem key={rt} value={rt}>{t(rt)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1" data-tour="ach-dates">
              <span className="t-label">{t('Période')}</span>
              <DateRangeFilter dateFrom={dateFrom} dateTo={dateTo} onDateFromChange={v => setFilters({ dateFrom: v })} onDateToChange={v => setFilters({ dateTo: v })} />
            </div>
            {hasActiveFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                {t('Réinitialiser')}
              </Button>
            )}
          </div>
        }
      />

      {/* PHONE — « À traiter | Tous » pills, then the queue as RecordCards
          grouped by the SAME urgency bands; search · sort · filters are in the
          top bar (mobile redesign 2026-09-14). */}
      {listenError && (
        <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-status-danger-fg/30 bg-status-danger-bg px-4 py-3 text-status-danger-fg">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p className="t-body-sm">
            {t('Les assignations n’ont pas pu être chargées — la liste ci-dessous peut être incomplète. Rechargez la page.')}
          </p>
        </div>
      )}
      {isPhone && (
        <PhoneChiffrageQueue
          loading={loading}
          groups={phoneGroups}
          scope={queueScope}
          onScopeChange={setQueueScope}
          nbATraiter={nbATraiter}
          nbTous={filteredChiffrages.length}
          showChiffreur={showChiffreurColumn}
          search={q}
          onSearchChange={phoneSearchChange}
          sortLabel={phoneSort === 'lointain' ? t('Délai le plus lointain') : t('Délai le plus proche')}
          onSort={phoneOpenSort}
          filterCount={appliedFilterCount}
          onOpenFilters={phoneOpenFilters}
          appliedChips={appliedChips}
          hasActiveFilter={hasActiveFilter}
          onResetFilters={resetFilters}
          renderDelaiChip={(entry) => renderDelaiChip(entry as QueueEntry)}
          dossierAssure={dossierAssure}
          dossierCompagnies={dossierCompagnies}
          renderAssure={renderAssure}
          onOpen={phoneOpenItem}
        />
      )}

      {/* Data table (element-specs §3 + A4 column order: identifier → deadline
          → status, decision columns adjacent and left-of-centre; « Assigné
          par » lives in the peek). The Card is the table's only frame.
          Desktop / tablet only — the phone renders the band list above. */}
      {!isPhone && (
        <DossierFilterChips
          dataTour="ach-band"
          ariaLabel={t('Filtrer par échéance')}
          loading={loading}
          tiles={([
            ['toutes', 'Toutes', scopedChiffrages.length, false],
            ['retard', 'En retard', nbRetard, true],
            ['aujourdhui', "Aujourd'hui", nbAujourdhui, false],
            ['avenir', 'À venir', nbAVenir, false],
          ] as const).map(([key, label, value, danger]) => ({
            key,
            label: t(label),
            value,
            danger,
            active: echeanceFilter === key,
            onClick: () => setEcheanceFilter(key),
          }))}
        />
      )}
      {!isPhone && (
      <Card className="overflow-hidden max-md:hidden" data-tour="ach-table">
        <Table regionLabel={t('Assignations au chiffrage')}>
          <TableHeader>
            <TableRow>
              <TableHead className={STICKY_HEAD}>{t('Dossier')}</TableHead>
              <TableHead data-tour="ach-delai">
                <SortableHeader label={t('Échéance')} sort={deadlineSort} onChange={setDeadlineSort} />
              </TableHead>
              <TableHead>{t('Statut')}</TableHead>
              <TableHead>{t("Nom d'assuré")}</TableHead>
              <TableHead>{t('Immatriculation')}</TableHead>
              {showChiffreurColumn && <TableHead>{t('Chiffreur')}</TableHead>}
              <TableHead>{t('Nature du dossier')}</TableHead>
              <TableHead>{t('Observations')}</TableHead>
              <TableHead>{t('Date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody ref={tbodyRef}>
            {loading ? (
              // Loading (element-specs §15: NN/g skeleton screens ✓ mirror the
              // final layout — row-shaped, 44 px, pulse only).
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={`sk-${i}`}>
                  <TableCell colSpan={colCount} className="p-0">
                    <SkeletonRow />
                  </TableCell>
                </TableRow>
              ))
            ) : renderRows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colCount} className="p-0">
                  {/* Empty state (element-specs §12: NN/g ✓ state + reason +
                      pathway; Polaris ✓ one action). The filtered variant names
                      the fix — clear the filters — as its ONE `tonal` action. */}
                  <EmptyState
                    icon={<Calculator />}
                    title={hasActiveFilter ? t('Aucun chiffrage pour ces filtres') : t('Aucun chiffrage assigné')}
                    description={hasActiveFilter
                      ? t('Élargissez la période ou réinitialisez les filtres pour revoir la file.')
                      : t('Les nouvelles assignations de chiffrage apparaîtront ici.')}
                    action={hasActiveFilter ? (
                      <Button variant="tonal" onClick={resetFilters}>{t('Réinitialiser les filtres')}</Button>
                    ) : undefined}
                    dashed={false}
                    className="border-0 bg-transparent py-10"
                  />
                </TableCell>
              </TableRow>
            ) : (
              renderRows.map((row) => {
                const { entry, idx } = row;
                const c = entry.item;
                const statut = dossierStatuts[c.dossierId] || 'Nouveau';
                const nature = dossierNatures[c.dossierId] || '';
                const today = isToday(c.createdAt);
                const obs = dossierObs[c.dossierId];
                const obsCount = obs?.count ?? 0;
                const dateLabel = formatDate(c.createdAt);
                const isFocused = focusIdx === idx;

                return (
                  // The whole row is the link (owner 2026-09-02; §3 "row =
                  // link") — clicks anywhere open the chiffrage; the inner
                  // Link and the obs button stop propagation. A1: the
                  // identifier keeps its real <a>.
                  <TableRow
                    key={c.id}
                    data-row-idx={idx}
                    data-state={isFocused ? 'focused' : undefined}
                    tabIndex={isFocused ? 0 : -1}
                    className={cn(
                      'group cursor-pointer',
                      // A7 — roving focus: same one-surface-step tint as hover
                      // + a calm ring so the rove survives the hover state.
                      isFocused && 'bg-surface-2 ring-1 ring-inset ring-primary/40',
                    )}
                    onClick={() => {
                      setFocusIdx(idx);
                      openChiffrage(c);
                    }}
                  >
                    {/* Frozen identifier column: sticky left, solid card so rows
                        scroll under it, hairline on its right edge (§3). */}
                    <TableCell className={cn(STICKY_CELL, isFocused && 'bg-surface-2')}>
                      <Link
                        href={`/assignations-chiffrage/${c.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openTab(c.id, c.dossierNom || `${t('Chiffrage')} ${c.id.slice(0, 6)}`);
                        }}
                        className="t-mono font-semibold hover:underline"
                        data-tour="ach-row"
                      >
                        {c.dossierNom || t('Sans réf.')}
                      </Link>
                    </TableCell>
                    {/* Échéance — label over its detail. */}
                    <TableCell>{renderDelai(entry)}</TableCell>
                    <TableCell>
                      {/* Status chip (§11: Carbon tag ✓ read-only category; label always, one pair per state). */}
                      <StatusChip status={statut} />
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate font-medium text-ink">{renderAssure(dossierAssure[c.dossierId]) ?? emptyCell}</TableCell>
                    {/* Values in full ink (addendum 5 — values stuck at ink-2 read gray). */}
                    <TableCell className="t-mono text-ink">{dossierMatricule[c.dossierId] || emptyCell}</TableCell>
                    {showChiffreurColumn && <TableCell className="text-ink">{c.assignedChiffreurNom || emptyCell}</TableCell>}
                    <TableCell className="text-ink">{nature || emptyCell}</TableCell>
                    <TableCell>
                      {/* Row action (§3/§8: 1–2 inline row actions as `ghost`
                          buttons; the count is the trailing figure). Opens the
                          observation history sheet. */}
                      {obsCount === 0 ? emptyCell : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); setObsHistoryDossier({ id: c.dossierId, refExpert: c.dossierNom }); }}
                          title={obs?.text || t("Voir l'historique des observations")}
                          aria-label={`${t('Voir les')} ${obsCount} ${obsCount > 1 ? t('observations') : t('observation')}`}
                        >
                          <MessageSquare />
                          <span className="tabular-nums">{obsCount}</span>
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-ink">
                      {/* Date is text → left-aligned like the other text columns;
                          the figure is Inter 600 tabular (addendum 3). Today = a
                          time chip with a label (§11) instead of tinting the row. */}
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="font-semibold tabular-nums">{dateLabel ?? emptyCell}</span>
                        {today && <Badge variant="time">{t("Aujourd'hui")}</Badge>}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
      )}

      {/* PHONE — the toolbar's selects and the period, in one sheet. */}
      {isPhone && (
        <FilterSheet<typeof filterDefaults>
          open={phoneFiltersOpen}
          onOpenChange={setPhoneFiltersOpen}
          value={filters}
          defaults={{ ...filters, compagnieFilter: 'Toutes', chiffreurFilter: 'Tous', typeReformeFilter: 'Tous', dateFrom: '', dateTo: '' }}
          onApply={(next) => setFilters(() => next)}
          countFor={(pending) => {
            const rows = applyQueueFilters(chiffrages, pending);
            return queueScope === 'a-traiter' ? rows.filter((c) => !c.completedAt).length : rows.length;
          }}
          noun={t('chiffrage')}
          nounPlural={t('chiffrages')}
          isSet={(p) =>
            p.compagnieFilter !== 'Toutes' || p.chiffreurFilter !== 'Tous' ||
            p.typeReformeFilter !== 'Tous' || !!p.dateFrom || !!p.dateTo
          }
        >
          {(pending, set) => (
            <>
              <FilterSection label={t('Compagnie')} set={pending.compagnieFilter !== 'Toutes'}>
                <FilterSelect
                  ariaLabel={t('Compagnie')}
                  value={pending.compagnieFilter}
                  onChange={(v) => set({ compagnieFilter: v })}
                  options={[
                    { value: 'Toutes', label: t('Toutes les compagnies') },
                    ...compagnieOptions.map(([name, count]) => ({ value: name, label: name, count })),
                  ]}
                />
              </FilterSection>
              {canSeeNameFilter && (
                <FilterSection label={t('Chiffreur')} set={pending.chiffreurFilter !== 'Tous'}>
                  <FilterSelect
                    ariaLabel={t('Chiffreur')}
                    value={pending.chiffreurFilter}
                    onChange={(v) => set({ chiffreurFilter: v })}
                    options={[
                      { value: 'Tous', label: t('Tous les chiffreurs') },
                      ...chiffreurOptions.map(([name, count]) => ({ value: name, label: name, count })),
                    ]}
                  />
                </FilterSection>
              )}
              <FilterSection label={t('Type de réforme')} set={pending.typeReformeFilter !== 'Tous'}>
                <FilterSelect
                  ariaLabel={t('Type de réforme')}
                  value={pending.typeReformeFilter}
                  onChange={(v) => set({ typeReformeFilter: v })}
                  options={[
                    { value: 'Tous', label: t('Tous les types') },
                    ...REFORME_TYPES.map((rt) => ({ value: rt, label: t(rt) })),
                  ]}
                />
              </FilterSection>
              <FilterSection label={t('Période')} set={!!pending.dateFrom || !!pending.dateTo}>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="t-label">{t('Du')}</span>
                    <input
                      type="date"
                      value={pending.dateFrom}
                      onChange={(e) => set({ dateFrom: e.target.value })}
                      className="h-12 w-full rounded-md border border-input bg-card px-3 text-[16px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="t-label">{t('Au')}</span>
                    <input
                      type="date"
                      value={pending.dateTo}
                      onChange={(e) => set({ dateTo: e.target.value })}
                      className="h-12 w-full rounded-md border border-input bg-card px-3 text-[16px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                </div>
              </FilterSection>
            </>
          )}
        </FilterSheet>
      )}

      {isPhone && (
        <SortSheet
          open={phoneSortOpen}
          onOpenChange={setPhoneSortOpen}
          value={phoneSort}
          options={[
            { value: 'proche', label: t('Délai le plus proche'), hint: t('En retard d’abord') },
            { value: 'lointain', label: t('Délai le plus lointain') },
          ]}
          onChange={(v) => setDeadlineSort(v === 'lointain' ? 'desc' : 'asc')}
        />
      )}

      {/* A8 — peek: read-mostly, never mints a workspace tab; Entrée / footer
          button does. */}
      <QueuePeekSheet
        open={peekOpen && !!peekData}
        onOpenChange={(open) => { if (!open) setPeekOpen(false); }}
        data={peekData}
        onOpen={() => {
          if (focusedEntry) {
            setPeekOpen(false);
            openChiffrage(focusedEntry.item);
          }
        }}
        onShowObservations={() => {
          if (!focusedEntry) return;
          const c = focusedEntry.item;
          setPeekOpen(false);
          setObsHistoryDossier({ id: c.dossierId, refExpert: c.dossierNom });
        }}
      />
      <ObservationHistorySheet
        open={!!obsHistoryDossier}
        onOpenChange={(open) => !open && setObsHistoryDossier(null)}
        dossier={obsHistoryDossier}
      />
    </div>
  );
}
