'use client';

/**
 * Tableau de bord — PHONE rendering of the three role dashboards (mobile
 * redesign 2026-09-14, `Phone.dc.html` ll. 381–397 « Pilotage / Tableau de
 * bord »). Desktop and tablet keep gestionnaire-/chiffreur-/terrain-dashboard.tsx
 * unchanged; `page.tsx` mounts these below `md` only.
 *
 * Same metric layer as the desktop views — `computeGestionnaireView`,
 * `computeChiffreurView`, `computeTerrainView`, `photosToChiffrageOpen` —
 * the only figure derived here is the gestionnaire's median open age (the
 * desktop draws the same population as age buckets). The screen is ONE column:
 *
 *   KPI line   the role's headline figures, one scrolling line
 *   Blocks     the role's work lists as cards (header · count chip ·
 *              « Voir tout › », first 3 rows), exceptions first
 *
 * The pies, donuts, bar lists and day columns of the desktop views are not
 * drawn on phones (mobile-synthesis §7): each one is folded into a figure on
 * the KPI line or a count chip.
 */

import { useMemo } from 'react';
import { Pie, SliceLegend, toSlices, type PieDatum } from './pie';
import { CompagnieBars } from './compagnie-split';
import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { format, isSameDay, startOfDay } from 'date-fns';
import { useT, dateFnsLocale } from '@/i18n';
import { assureName } from '@/lib/dossier-label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DateBlock } from '@/components/ui/date-block';
import { RECORD_CARD_CLASS, RecordCardActions } from '@/components/ui/record-card';
import type { Rappel } from '@/hooks/use-rappels';
import type { FunnelDossier } from '../monitoring/funnel';
import type { SlaItem } from '../monitoring/metrics';
import {
  computeChiffreurView,
  computeGestionnaireView,
  computeTerrainView,
  dossierInPortfolio,
  isOpenDossier,
  missionOwnedBy,
  toDate,
  type MissionView,
  type PersonRef,
  type QueueEntry,
  type WorkItem,
} from './metrics';
import { compagnieSplit, photosToChiffrageOpen } from './analytics';
import { filtersHref } from '@/hooks/use-persisted-filters';
import type { DashboardChiffrage, DashboardMission } from './use-dashboard-data';
import { useMissionPhotos } from './use-mission-photos';
import { fmtHours } from './ui';
import { PhoneBlock, PhoneBlockRow, PhoneKpiLine, fmtDaysFr, type PhoneKpi } from './phone-blocks';

/** Design: three rows per block, the rest behind « Voir tout ». */
const ROWS = 3;

/**
 * Median age (calendar days since the requête, else the creation) of the
 * open dossiers in scope — the same population and day arithmetic as the
 * desktop's « Âge des ouverts » buckets (`computeGestionnaireView`), reduced
 * to one figure for the KPI line. Null when nothing is open.
 */
function medianOpenAgeDays(dossiers: FunnelDossier[], now: Date, person: PersonRef | null): number | null {
  const today = startOfDay(now).getTime();
  const days: number[] = [];
  for (const d of dossiers) {
    if (person && !dossierInPortfolio(d as any, person)) continue;
    if (!isOpenDossier(d)) continue;
    // A requête dated in the future falls back on the creation, and no age is
    // negative — the desktop buckets' rule (QA GE-007).
    const typed = toDate(d.dateRequete);
    const requete = typed && typed.getTime() <= now.getTime() ? typed : toDate(d.createdAt) ?? typed;
    if (!requete) continue;
    days.push(Math.max(0, Math.floor((today - startOfDay(requete).getTime()) / 86_400_000)));
  }
  if (days.length === 0) return null;
  days.sort((a, b) => a - b);
  const mid = days.length >> 1;
  return days.length % 2 ? days[mid] : (days[mid - 1] + days[mid]) / 2;
}

const refOfDossier = (d: FunnelDossier | null | undefined, fallback: string): string => {
  const raw = (d as any)?.refExpert;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
};
const whoOfDossier = (d: FunnelDossier | null | undefined): string => assureName((d as any)?.assure) || ((d as any)?.compagnie ?? '');

// ── Gestionnaire ────────────────────────────────────────────────────────────

export interface PhoneGestionnaireDashboardProps {
  dossiers: FunnelDossier[];
  chiffrages?: DashboardChiffrage[];
  sla: SlaItem[];
  rappelsRecus: Rappel[];
  holidays: ReadonlySet<string>;
  now: Date;
  person: PersonRef | null;
  loading: boolean;
  /** Admin « view as » / team roll-up: the rappels are the signed-in user's, so their block is hidden. */
  viewAs?: boolean;
}

export function PhoneGestionnaireDashboard({ dossiers, chiffrages = [], sla, rappelsRecus, holidays, now, person, loading, viewAs }: PhoneGestionnaireDashboardProps) {
  const t = useT();
  const view = useMemo(() => computeGestionnaireView(dossiers, sla, rappelsRecus, holidays, now, person), [dossiers, sla, rappelsRecus, holidays, now, person]);
  const handoff = useMemo(() => photosToChiffrageOpen(dossiers, chiffrages, holidays, now, person), [dossiers, chiffrages, holidays, now, person]);
  const { tiles } = view;
  const attente = view.enAttente.reduce((n, g) => n + g.count, 0);
  const unread = useMemo(() => rappelsRecus.filter((r) => !r.read), [rappelsRecus]);
  const medianAge = useMemo(() => medianOpenAgeDays(dossiers, now, person), [dossiers, now, person]);
  // Same link as the desktop tile: the dossiers list's « En retard » rows.
  // The list already holds this gestionnaire's compagnies, so no « Créé
  // par » filter (2026-10-14: it was saved with the list's filters and kept
  // hiding colleagues' dossiers afterwards).
  const lateHref = filtersHref('/dossiers', {
    scope: 'a-traiter',
    lateOnly: true,
    sortByCreation: 'asc',
  });

  const kpis: PhoneKpi[] = [
    { key: 'ouverts', value: tiles.enCours, label: t('ouverts'), href: '/dossiers' },
    { key: 'retard', value: tiles.enRetard, label: t('en retard'), danger: tiles.enRetard > 0, href: lateHref },
    // Duration figure (design « 4,2 j »): median age of the open dossiers.
    { key: 'age', value: fmtDaysFr(medianAge, medianAge != null && Number.isInteger(medianAge) ? 0 : 1), label: t('âge médian') },
    { key: 'attente', value: attente, label: t('en attente d’un tiers') },
    { key: 'termines', value: tiles.termines7, label: `${t('terminés')} / 7 j` },
  ];
  if (!viewAs) kpis.splice(3, 0, { key: 'rappels', value: tiles.rappelsNonLus, label: t('rappels non lus'), href: '/mes-rappels' });

  const rowOf = (w: WorkItem, withWho = true) => (
    <PhoneBlockRow
      key={w.id}
      href={`/dossiers/${w.dossier.id}`}
      id={refOfDossier(w.dossier, w.dossier.id)}
      who={withWho ? whoOfDossier(w.dossier) || t(w.todo.label) : t(w.todo.label)}
      time={w.since ? fmtHours(w.ageHours) : undefined}
      timeTone={w.late ? 'danger' : 'neutral'}
    />
  );

  const late = view.aTraiter.filter((w) => w.late);

  /** « Où sont mes dossiers » + « Répartition par compagnie » (owner 2026-12-17). */
  const etapeData: PieDatum[] = view.parEtape.map((s) => ({ key: String(s.stepId), label: t(s.label), value: s.count, late: s.late }));
  const etapeSlices = toSlices(etapeData).slices;
  const split = useMemo(() => {
    const mine = person ? dossiers.filter((d) => dossierInPortfolio(d as any, person)) : dossiers;
    return compagnieSplit(mine, new Set(view.lateDossiers.map((d) => d.id)));
  }, [dossiers, person, view.lateDossiers]);

  return (
    <div className="flex flex-col gap-2">
      {/* The page header (and its subtitle) is not painted on a phone: say
          whose dossiers these are here (QA GE-006/007). */}
      {!viewAs && <p className="t-caption px-1">{t('Les dossiers de vos compagnies')}</p>}
      <PhoneKpiLine items={kpis} />

      <PhoneBlock
        title={t('Où sont mes dossiers')}
        caption={`${view.openCount} ${t('ouverts')}, ${t('par prochaine étape')} · ${t('en rouge, en retard')}`}
        emptyText={t('Aucun dossier ouvert')}
        loading={loading}
        dataTour="dash-etapes"
      >
        {etapeSlices.length > 0 && (
          <li className="flex flex-col items-center gap-4 border-t border-hairline px-3.5 py-4">
            <Pie data={etapeData} label={t('Dossiers ouverts par prochaine étape')} caption={t('Mes dossiers par étape')} size={176} />
            <SliceLegend slices={etapeSlices} className="w-full space-y-2" />
          </li>
        )}
      </PhoneBlock>

      <PhoneBlock title={t('Répartition par compagnie')} emptyText={t('Aucun dossier en cours')} loading={loading}>
        {split.length > 0 && (
          <li className="border-t border-hairline px-3.5 py-4">
            <CompagnieBars rows={split} />
          </li>
        )}
      </PhoneBlock>

      {/* Exceptions first (Few: the exception is the reason to open the page). */}
      {(loading || late.length > 0) && (
        <PhoneBlock title={t('Hors délai')} count={late.length} countTone="danger" moreHref="/dossiers" loading={loading} dataTour="dash-late">
          {late.slice(0, ROWS).map((w) => rowOf(w))}
        </PhoneBlock>
      )}

      <PhoneBlock
        title={t('À traiter')}
        count={view.aTraiter.length}
        moreHref="/dossiers"
        moreLabel={t('Voir tout')}
        emptyText={t('Rien à traiter — vos dossiers avancent.')}
        loading={loading}
        dataTour="dash-worklist"
      >
        {view.aTraiter.filter((w) => !w.late).slice(0, ROWS).map((w) => rowOf(w))}
      </PhoneBlock>

      <PhoneBlock
        title={t('Sans mouvement')}
        count={view.sansMouvement.length}
        countTone="danger"
        caption={t('Aucune action depuis plus de 2 j ouvrés')}
        moreHref={view.sansMouvement.length > ROWS ? '/dossiers' : undefined}
        emptyText={t('Tous vos dossiers ont bougé récemment.')}
        loading={loading}
      >
        {view.sansMouvement.slice(0, ROWS).map((w) => rowOf(w, false))}
      </PhoneBlock>

      <PhoneBlock
        title={t('Photos reçues, chiffrage à demander')}
        count={handoff.length}
        moreHref={handoff.length > ROWS ? '/dossiers' : undefined}
        emptyText={t('Tout ce qui est photographié est parti au chiffrage.')}
        loading={loading}
      >
        {handoff.slice(0, ROWS).map((h) => (
          <PhoneBlockRow
            key={h.dossier.id}
            href={`/dossiers/${h.dossier.id}`}
            id={refOfDossier(h.dossier, h.dossier.id)}
            who={whoOfDossier(h.dossier)}
            time={fmtHours(h.sinceHours)}
            timeTone={h.sinceHours > 24 ? 'danger' : 'neutral'}
          />
        ))}
      </PhoneBlock>

      {!viewAs && (
        <PhoneBlock
          title={t('Rappels non lus')}
          count={unread.length}
          countTone="info"
          moreHref="/mes-rappels"
          emptyText={t('rien en attente de lecture')}
          loading={loading}
        >
          {unread.slice(0, ROWS).map((r) => {
            const at = toDate(r.createdAt);
            return (
              <PhoneBlockRow
                key={r.id}
                href={`/mes-rappels?rappel=${encodeURIComponent(r.id)}`}
                id={r.dossierRef || r.dossierId}
                who={r.senderNom || '—'}
                time={at ? format(at, 'd MMM', { locale: dateFnsLocale() }) : undefined}
              />
            );
          })}
        </PhoneBlock>
      )}
    </div>
  );
}

// ── Chiffreur ───────────────────────────────────────────────────────────────

export interface PhoneChiffreurDashboardProps {
  chiffrages: DashboardChiffrage[];
  dossiers: FunnelDossier[];
  holidays: ReadonlySet<string>;
  now: Date;
  person: PersonRef | null;
  loading: boolean;
}

const refOfEntry = (e: QueueEntry): string => {
  // Truthy, not `??`, and never the raw Firestore id (QA bug Chiffreur 001).
  const raw = (e.dossier as any)?.refExpert || e.chiffrage.dossierNom;
  return typeof raw === 'string' && raw.trim() && raw.trim() !== e.chiffrage.dossierId ? raw.trim() : 'Sans réf.';
};
const whoOfEntry = (e: QueueEntry): string => {
  const d: any = e.dossier;
  return d?.garageName || d?.compagnie || e.chiffrage.sentByNom || '';
};

export function PhoneChiffreurDashboard({ chiffrages, dossiers, holidays, now, person, loading }: PhoneChiffreurDashboardProps) {
  const t = useT();
  const view = useMemo(() => computeChiffreurView(chiffrages, dossiers, holidays, now, person), [chiffrages, dossiers, holidays, now, person]);
  const { tiles } = view;

  const kpis: PhoneKpi[] = [
    { key: 'attente', value: tiles.enAttente, label: t('en attente'), href: '/assignations-chiffrage' },
    { key: 'hors', value: tiles.horsDelai, label: t('hors délai'), danger: tiles.horsDelai > 0 },
    { key: 'rev', value: tiles.revisionsEnAttente, label: t('révisions') },
    { key: 'termines', value: tiles.termines7, label: `${t('terminés')} / 7 j` },
    { key: 'delais', value: tiles.dansDelais30.pct == null ? '—' : `${tiles.dansDelais30.pct} %`, label: `${t('dans les délais')} · 30 j` },
  ];

  const rowOf = (e: QueueEntry) => {
    const late = e.late;
    const time = late ? `+${fmtHours(e.elapsedHours - 24)}` : fmtHours(e.remainingHours);
    return (
      <PhoneBlockRow
        key={e.chiffrage.id}
        href={`/assignations-chiffrage/${e.chiffrage.id}`}
        id={refOfEntry(e)}
        who={whoOfEntry(e)}
        chip={e.revision ? <Badge variant="info">{`${e.round}ᵉ ${t('accord')}`}</Badge> : undefined}
        time={time}
        timeTone={late ? 'danger' : e.band === 'À venir' ? 'neutral' : 'time'}
        ariaLabel={`${refOfEntry(e)} · ${late ? t('dépassée depuis') : t('échéance dans')} ${fmtHours(late ? e.elapsedHours - 24 : e.remainingHours)}`}
      />
    );
  };

  const late = view.queue.filter((e) => e.late);
  const next = view.queue.filter((e) => !e.late);
  const revisions = view.queue.filter((e) => e.revision);

  return (
    <div className="flex flex-col gap-2">
      <PhoneKpiLine items={kpis} />

      {(loading || late.length > 0) && (
        <PhoneBlock title={t('Dépassées')} count={late.length} countTone="danger" caption={t('au-delà de 24 h ouvrées · dépassement')} moreHref="/assignations-chiffrage" loading={loading} dataTour="dash-late">
          {late.slice(0, ROWS).map(rowOf)}
        </PhoneBlock>
      )}

      <PhoneBlock
        title={t('Ma file')}
        count={view.queue.length}
        caption={t('Le premier est le prochain à chiffrer · temps restant')}
        moreHref="/assignations-chiffrage"
        moreLabel={t('Ouvrir la file')}
        emptyText={t('File vide — aucun chiffrage en attente.')}
        loading={loading}
        dataTour="dash-worklist"
      >
        {next.slice(0, ROWS).map(rowOf)}
      </PhoneBlock>

      <PhoneBlock
        title={t('Révisions')}
        count={revisions.length}
        countTone="info"
        moreHref={revisions.length > ROWS ? '/assignations-chiffrage' : undefined}
        emptyText={t('Aucune révision en attente.')}
        loading={loading}
      >
        {revisions.slice(0, ROWS).map(rowOf)}
      </PhoneBlock>
    </div>
  );
}

// ── Agent de Terrain ────────────────────────────────────────────────────────

export interface PhoneTerrainDashboardProps {
  missions: DashboardMission[];
  dossiers: FunnelDossier[];
  holidays: ReadonlySet<string>;
  now: Date;
  person: PersonRef | null;
  loading: boolean;
}

const refOfMission = (v: MissionView): string => {
  const raw = (v.dossier as any)?.refExpert || v.mission.dossierNom;
  return typeof raw === 'string' && raw.trim() && raw.trim() !== v.mission.dossierId ? raw.trim() : 'Sans réf.';
};
const whoOfMission = (v: MissionView): string => assureName((v.dossier as any)?.assure) || (v.dossier as any)?.compagnie || '';
const phoneOfMission = (v: MissionView): string | null => {
  const a: any = (v.dossier as any)?.assure;
  const p = typeof a === 'object' && a ? a.telephone || a.whatsapp || a.telephone2 : null;
  return typeof p === 'string' && p.trim() ? p.trim() : null;
};
const placeOfMission = (v: MissionView): string => [v.mission.zone, v.mission.adresse].filter((s) => typeof s === 'string' && s.trim()).join(' · ');
const hrefOfMission = (v: MissionView): string => `/assignations-atg/${v.mission.dossierId}${v.type ? `?mission=${encodeURIComponent(v.type)}` : ''}`;
const mapsHref = (v: MissionView): string | null => {
  const dest = placeOfMission(v);
  return dest ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving` : null;
};

const NO_MISSIONS: DashboardMission[] = [];

export function PhoneTerrainDashboard({ missions, dossiers, holidays, now, person, loading: dataLoading }: PhoneTerrainDashboardProps) {
  const t = useT();
  // Visits close on the photos themselves (QA bug AT 008); nothing is listed
  // until they answered, rather than a row that leaves a second later.
  const mine = useMemo(() => (person ? missions.filter((m) => missionOwnedBy(m, person)) : missions), [missions, person]);
  const { photos, ready: photosReady } = useMissionPhotos(mine);
  const loading = dataLoading || !photosReady;
  const view = useMemo(
    () => computeTerrainView(photosReady ? missions : NO_MISSIONS, dossiers, holidays, now, person, photos),
    [photosReady, missions, dossiers, holidays, now, person, photos],
  );
  const next = view.next;
  const fmtTime = (d: Date | null) => (d ? format(d, 'HH:mm', { locale: dateFnsLocale() }) : '—');
  const fmtDay = (d: Date | null) => (d ? format(d, 'EEE d', { locale: dateFnsLocale() }) : '');

  const kpis: PhoneKpi[] = [
    { key: 'today', value: view.today.length, label: t('aujourd’hui'), href: '/assignations-atg' },
    { key: 'late', value: view.late.length, label: t('en retard'), danger: view.late.length > 0 },
    { key: 'photos', value: view.photosAEnvoyer.length, label: t('photos à envoyer') },
    { key: 'week', value: `${view.tiles.semaineFaites} / ${view.tiles.semainePlanifiees}`, label: t('cette semaine') },
    { key: 'tomorrow', value: view.tomorrow.length, label: t('demain') },
  ];

  const typeChip = (v: MissionView) => (v.type ? <Badge variant="neutral">{t(v.type)}</Badge> : undefined);

  return (
    <div className="flex flex-col gap-2">
      <PhoneKpiLine items={kpis} />

      {/* Prochaine mission — the one terracotta anchor of the screen. */}
      <section className={RECORD_CARD_CLASS} data-tour="dash-next">
        <div className="flex items-center gap-2 px-3.5 pb-1 pt-2.5">
          <h2 className="text-[15px] font-semibold leading-5 text-ink">{t('Prochaine mission')}</h2>
          {next?.rdv && isSameDay(next.rdv, now) && <Badge variant="time">{t("Aujourd'hui")}</Badge>}
        </div>
        {loading ? (
          <div className="space-y-2 px-3.5 pb-3.5 pt-1" aria-busy="true">
            <div className="h-11 w-[52px] animate-pulse rounded-lg bg-surface-2" />
            <div className="h-4 w-48 animate-pulse rounded bg-surface-2" />
          </div>
        ) : !next ? (
          <p className="flex min-h-[48px] items-center px-3.5 pb-2 text-[14px] text-ink-2">
            {view.late.length > 0 ? t('Aucune mission planifiée à venir.') : t('Journée terminée — aucune mission à venir.')}
          </p>
        ) : (
          <>
            <Link href={hrefOfMission(next)} className="flex items-start gap-2.5 px-3.5 pb-2.5 pt-1 active:bg-surface-2/60">
              <DateBlock time={fmtTime(next.rdv)} day={fmtDay(next.rdv)} emphasis="next" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[12px] font-semibold leading-4 tabular-nums text-ink-3">{refOfMission(next)}</span>
                  {typeChip(next)}
                </span>
                {whoOfMission(next) && <span className="text-[15px] font-semibold leading-[1.3] text-ink [text-wrap:pretty]">{whoOfMission(next)}</span>}
                {placeOfMission(next) && (
                  <span className="flex items-start gap-1 text-[12px] leading-4 text-ink-3">
                    <MapPin className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span>{placeOfMission(next)}</span>
                  </span>
                )}
              </span>
            </Link>
            <RecordCardActions>
              <Button asChild className="flex-1 font-semibold max-md:min-h-0">
                <Link href={hrefOfMission(next)}>{next.checkedIn ? t('Envoyer les photos') : t('Ouvrir la mission')}</Link>
              </Button>
              <Button asChild={!!mapsHref(next)} variant="outline" size="icon" className="max-md:h-9 max-md:w-9 max-md:min-h-0" disabled={!mapsHref(next)} aria-label={t('Itinéraire')}>
                {mapsHref(next) ? (
                  <a href={mapsHref(next)!} target="_blank" rel="noopener noreferrer">
                    <MapPin aria-hidden />
                  </a>
                ) : (
                  <MapPin aria-hidden />
                )}
              </Button>
              <Button asChild={!!phoneOfMission(next)} variant="outline" size="icon" className="max-md:h-9 max-md:w-9 max-md:min-h-0" disabled={!phoneOfMission(next)} aria-label={t('Appeler')}>
                {phoneOfMission(next) ? (
                  <a href={`tel:${phoneOfMission(next)}`}>
                    <Phone aria-hidden />
                  </a>
                ) : (
                  <Phone aria-hidden />
                )}
              </Button>
            </RecordCardActions>
            {(!mapsHref(next) || !phoneOfMission(next)) && (
              <p className="px-3.5 pb-2.5 text-[12px] leading-4 text-ink-3">
                {[!mapsHref(next) && t('Aucune adresse sur la mission'), !phoneOfMission(next) && t('Aucun numéro sur le dossier')].filter(Boolean).join(' · ')}
              </p>
            )}
          </>
        )}
      </section>

      {(loading || view.late.length > 0) && (
        <PhoneBlock title={t('En retard')} count={view.late.length} countTone="danger" caption={t('RDV passé sans photos, ou plus de 24 h ouvrées')} moreHref="/assignations-atg" loading={loading} dataTour="dash-late">
          {view.late.slice(0, ROWS).map((v) => (
            <PhoneBlockRow
              key={`${v.mission.dossierId}-${v.mission.id}`}
              href={hrefOfMission(v)}
              id={refOfMission(v)}
              who={whoOfMission(v)}
              chip={typeChip(v)}
              time={v.lateReason === 'rdv' ? fmtDay(v.rdv) : fmtHours(v.ageHours)}
              timeTone="danger"
            />
          ))}
        </PhoneBlock>
      )}

      <PhoneBlock
        title={t('Visites aujourd’hui')}
        count={view.today.length}
        countTone="time"
        moreHref="/assignations-atg"
        moreLabel={t('Toutes les missions')}
        emptyText={t("Aucune visite planifiée aujourd'hui")}
        loading={loading}
        dataTour="dash-worklist"
      >
        {view.today.slice(0, ROWS).map((v) => (
          <PhoneBlockRow
            key={`${v.mission.dossierId}-${v.mission.id}`}
            href={hrefOfMission(v)}
            id={refOfMission(v)}
            who={whoOfMission(v)}
            chip={typeChip(v)}
            time={fmtTime(v.rdv)}
            timeTone={v.done ? 'neutral' : 'time'}
          />
        ))}
      </PhoneBlock>

      {(loading || view.photosAEnvoyer.length > 0) && (
        <PhoneBlock title={t('Photos à envoyer')} count={view.photosAEnvoyer.length} countTone="warning" caption={t('Pointage fait, photos pas encore envoyées')} loading={loading}>
          {view.photosAEnvoyer.slice(0, ROWS).map((v) => (
            <PhoneBlockRow key={`${v.mission.dossierId}-${v.mission.id}`} href={hrefOfMission(v)} id={refOfMission(v)} who={whoOfMission(v)} chip={typeChip(v)} time={fmtDay(v.rdv)} />
          ))}
        </PhoneBlock>
      )}

      {/* Every mission still to do — today's included, then the next days (QA
          bug AT 010: a visit later today showed in « Visites aujourd'hui »
          only). Today's rows carry the time alone, in the time colour. */}
      <PhoneBlock
        title={t('Prochaines missions')}
        count={view.upcoming.length}
        caption={
          [
            view.today.length > 0 && `${view.today.length} ${t('aujourd’hui')}`,
            view.tomorrow.length > 0 && `${view.tomorrow.length} ${t('demain')}`,
          ]
            .filter(Boolean)
            .join(' · ') || undefined
        }
        moreHref={view.upcoming.length > ROWS ? '/assignations-atg' : undefined}
        emptyText={t('Aucune mission planifiée à venir')}
        loading={loading}
      >
        {view.upcoming.slice(0, ROWS).map((v) => {
          const isToday = !!v.rdv && isSameDay(v.rdv, now);
          return (
            <PhoneBlockRow
              key={`${v.mission.dossierId}-${v.mission.id}`}
              href={hrefOfMission(v)}
              id={refOfMission(v)}
              who={whoOfMission(v)}
              chip={typeChip(v)}
              time={isToday ? fmtTime(v.rdv) : `${fmtDay(v.rdv)} ${fmtTime(v.rdv)}`}
              timeTone={isToday ? 'time' : 'neutral'}
            />
          );
        })}
      </PhoneBlock>
    </div>
  );
}
