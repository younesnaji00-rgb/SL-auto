/**
 * When photos count for a terrain mission (QA bugs AT 008 / AT 010).
 *
 * A planification is one VISIT. Its photos are the photos of its phase
 * (`dossiers/{id}/photos`, `category` avant / en_cours / apres) taken from
 * the start of its RDV day on — from its creation when it has no RDV:
 *   • the photos themselves close the visit, stamped or not: AT uploads made
 *     before 2026-09-24 never wrote `datePhotos<Phase>` nor `photosSentAt`,
 *     so their visits stayed « Photos pas encore envoyées » for ever (AT 008);
 *   • photos taken before the RDV day never close a later visit of the same
 *     phase: the upload used to stamp every planification of the phase,
 *     future ones included, and those vanished from « Prochaines missions »
 *     (AT 010);
 *   • a later upload still closes an earlier, missed visit of the phase — a
 *     re-planned RDV is done once the phase has its photos.
 * A photo is SENT once its file is in Storage (`url`, no `pendingUpload`), the
 * test every document grid uses: a photo still in the offline queue is
 * exactly « photos pas encore envoyées ».
 */

import { isSameDay, startOfDay } from 'date-fns';
import { toDate } from '@/lib/dossier-steps';
import { normalizeTypeMission, type TypeMission } from '@/lib/type-mission';

export type PhotoCategory = 'avant' | 'en_cours' | 'apres';

export const PHASE_OF_PHOTO_CATEGORY: Record<PhotoCategory, TypeMission> = {
  avant: 'Avant',
  en_cours: 'En cours',
  apres: 'Après',
};

/** Times of the sent photos of one dossier, per phase, oldest first. */
export type PhasePhotoTimes = Partial<Record<TypeMission, Date[]>>;

/** The moment from which a photo of the visit's phase counts for it. */
export function missionPhotoAnchor(rdv: Date | null, createdAt: Date | null): Date | null {
  return rdv ? startOfDay(rdv) : createdAt;
}

export function isSentPhoto(p: { url?: unknown; pendingUpload?: unknown } | null | undefined): boolean {
  return !!p?.url && !p.pendingUpload;
}

/** When the photo reached the dossier: `uploadedAt`, else the upload helper's own `dateUpload`. */
export function photoTakenAt(p: Record<string, unknown> | null | undefined): Date | null {
  return toDate(p?.uploadedAt) ?? toDate(p?.dateUpload);
}

/** Photo docs → the times of the SENT ones per phase (undated ones cannot place a visit). */
export function photoTimesByPhase(photos: ReadonlyArray<Record<string, unknown>>): PhasePhotoTimes {
  const out: PhasePhotoTimes = {};
  for (const p of photos) {
    const phase = PHASE_OF_PHOTO_CATEGORY[(p.category as PhotoCategory) || 'avant'];
    if (!phase || !isSentPhoto(p)) continue;
    const at = photoTakenAt(p);
    if (!at) continue;
    (out[phase] ??= []).push(at);
  }
  for (const list of Object.values(out)) list?.sort((a, b) => a.getTime() - b.getTime());
  return out;
}

/**
 * A visit's `photosSentAt` stamp counts when written from its RDV day on, or
 * when the upload flagged it as an early visit (`photosSentEarly`). An older
 * stamp is the old « every planification of the phase » write.
 */
export function isValidPhotosSentAt(sentAt: Date | null, anchor: Date | null, early: boolean): boolean {
  if (!sentAt) return false;
  return early || !anchor || sentAt >= anchor;
}

export interface StampablePlan {
  id?: string;
  dateRDV?: unknown;
  createdAt?: unknown;
  checkinAt?: unknown;
  active?: boolean;
  photosSentAt?: unknown;
  photosSentEarly?: boolean;
}

/**
 * The planifications (of ONE phase) a photo upload at `at` belongs to:
 *   • the visit the agent is checked into TODAY although its RDV is later —
 *     the agent is at that visit, so it is the one these photos close,
 *     flagged `early` (QA 008, retest 2026-11-20: the arrival was recorded on
 *     the 20th for the visit of the 21st, the stamp went to two missed
 *     October visits, and the visit of the 21st stayed « Photos à envoyer »);
 *   • otherwise every visit whose RDV day has come (or that has no RDV) and
 *     is not stamped yet;
 *   • otherwise, when none is due, the nearest upcoming visit only (the agent
 *     came early), flagged `early`.
 * A future visit is never stamped by another visit's photos. Missed visits
 * need no stamp in the first case: a photo taken after their RDV day closes
 * them by itself.
 */
export function photoStampTargets(plans: ReadonlyArray<StampablePlan>, at: Date): { ids: string[]; early: boolean } {
  const live = plans.filter((p): p is StampablePlan & { id: string } => !!p?.id && p.active !== false);
  const stamped = (p: StampablePlan) =>
    isValidPhotosSentAt(toDate(p.photosSentAt), missionPhotoAnchor(toDate(p.dateRDV), toDate(p.createdAt)), p.photosSentEarly === true);
  let checkedInEarly: { id: string; rdv: number } | null = null;
  for (const p of live) {
    const checkin = toDate(p.checkinAt);
    const rdv = toDate(p.dateRDV);
    if (!checkin || !rdv || !isSameDay(checkin, at) || startOfDay(rdv) <= at || stamped(p)) continue;
    if (!checkedInEarly || rdv.getTime() < checkedInEarly.rdv) checkedInEarly = { id: p.id, rdv: rdv.getTime() };
  }
  if (checkedInEarly) return { ids: [checkedInEarly.id], early: true };
  const due = live.filter((p) => {
    const rdv = toDate(p.dateRDV);
    return !rdv || startOfDay(rdv) <= at;
  });
  if (due.length > 0) return { ids: due.filter((p) => !stamped(p)).map((p) => p.id), early: false };
  let nearest: { id: string; rdv: number; done: boolean } | null = null;
  for (const p of live) {
    const rdv = toDate(p.dateRDV)?.getTime();
    if (rdv === undefined) continue;
    if (!nearest || rdv < nearest.rdv) nearest = { id: p.id, rdv, done: stamped(p) };
  }
  if (!nearest || nearest.done) return { ids: [], early: true };
  return { ids: [nearest.id], early: true };
}

export interface PhasedPlan {
  typeMission?: unknown;
  dateRDV?: unknown;
  checkinAt?: unknown;
  createdAt?: unknown;
  active?: boolean;
}

/**
 * The phase a mission screen should open on when nothing asks for one: the
 * phase of the visit the agent is checked into today, else of a visit planned
 * today, else of the nearest upcoming visit, else of the latest planned one.
 * The plate-scan « Ajouter photos / documents » always opened « Avant », so a
 * checked-in « En cours » visit got its photos filed as « Avant » and stayed
 * « Photos à envoyer » (QA 008).
 */
export function currentMissionPhase(plans: ReadonlyArray<PhasedPlan>, now: Date): TypeMission | null {
  const live = plans
    .map((p) => ({ p, phase: normalizeTypeMission(p?.typeMission) }))
    .filter((x): x is { p: PhasedPlan; phase: TypeMission } => !!x.phase && x.p.active !== false);
  if (live.length === 0) return null;
  const checkedIn = live.find(({ p }) => { const c = toDate(p.checkinAt); return !!c && isSameDay(c, now); });
  if (checkedIn) return checkedIn.phase;
  const today = live.find(({ p }) => { const r = toDate(p.dateRDV); return !!r && isSameDay(r, now); });
  if (today) return today.phase;
  const upcoming = live
    .map((x) => ({ ...x, rdv: toDate(x.p.dateRDV) }))
    .filter((x) => !!x.rdv && x.rdv > now)
    .sort((a, b) => a.rdv!.getTime() - b.rdv!.getTime());
  if (upcoming.length > 0) return upcoming[0].phase;
  const when = (p: PhasedPlan) => (toDate(p.dateRDV) ?? toDate(p.createdAt))?.getTime() ?? 0;
  return [...live].sort((a, b) => when(b.p) - when(a.p))[0].phase;
}
