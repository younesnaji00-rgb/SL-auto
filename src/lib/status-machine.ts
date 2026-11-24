/**
 * Pure status-machine helpers. Derives canonical status labels from domain
 * events (create, planification, photo, sendToChiffrage, chiffreurSave) and
 * exposes predicates for UI filtering / gating.
 *
 * « Accord envoyé » is no longer reached: it was set by the chiffrage page's
 * « Envoyer par mail », removed with all e-mail sending on 2026-11-24 (owner:
 * drop the step). Dossiers already in that statut keep it, so the predicates
 * below still know it.
 *
 * This module is intentionally pure — no Firebase imports, no side effects —
 * so it can be unit-tested and invoked from client/server equally. Callers
 * live elsewhere (tasks #9, #10, #11 wire this in).
 */

/** Event union consumed by deriveStatus. Discriminated on `kind`. */
export type StatusEvent =
  | { kind: 'create' }
  | { kind: 'planification'; typeMission: 'Avant' | 'En cours' | 'Après' }
  | { kind: 'photo'; category: 'avant' | 'en_cours' | 'apres' }
  | { kind: 'sendToChiffrage' }
  | { kind: 'chiffreurSave'; accordKind: 'accord' | 'proposition'; ordinal: number };

/**
 * Derives the canonical status label for a given domain event.
 * Throws at compile time (exhaustiveness check) if a new event `kind` is
 * added without a matching branch.
 */
export function deriveStatus(event: StatusEvent): string {
  switch (event.kind) {
    case 'create':
      return 'Création dossier';
    case 'planification': {
      switch (event.typeMission) {
        case 'Avant':
          return 'Planification programmée avant';
        case 'En cours':
          return 'Planification programmée en cours';
        case 'Après':
          return 'Planification programmée après';
        default: {
          const _exhaustive: never = event.typeMission;
          return _exhaustive;
        }
      }
    }
    case 'photo': {
      switch (event.category) {
        case 'avant':
          return 'Planification expertise avant';
        case 'en_cours':
          return 'Planification expertise en cours';
        case 'apres':
          return 'Planification expertise après';
        default: {
          const _exhaustive: never = event.category;
          return _exhaustive;
        }
      }
    }
    case 'sendToChiffrage':
      return 'Chiffrage en cours';
    case 'chiffreurSave':
      return ordinalAccordLabel(event.accordKind, event.ordinal);
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

/**
 * Maps (accordKind, ordinal) → label. Uncapped — emits `Nème` for any N≥2
 * (parallels round-3 #18's uncap of `mapToAccorde`). Returns `string` because
 * the literal CanonicalStatut union only covers up through 3ème; 4ème+ values
 * are dynamic strings written to `dossier.statut` (typed `string`).
 */
export function ordinalAccordLabel(
  accordKind: 'accord' | 'proposition',
  ordinal: number,
): string {
  const n = Math.max(1, Math.floor(ordinal));
  if (accordKind === 'accord') {
    return n === 1 ? 'Accord' : `${n}ème accord`;
  }
  return n === 1 ? "Proposition d'accord" : `${n}ème proposition d'accord`;
}

/** True when the label is one of the 6 Planification * states. */
export function isPlanificationStatus(s: string): boolean {
  return typeof s === 'string' && s.startsWith('Planification ');
}

/** Set of all accord-family labels (including Accord envoyé). */
const ACCORD_STATUSES: ReadonlySet<string> = new Set<string>([
  'Accord',
  'Proposition d\'accord',
  '2ème accord',
  '2ème proposition d\'accord',
  '3ème accord',
  '3ème proposition d\'accord',
  'Accord envoyé',
]);

/** True when the label is an accord, a proposition d'accord, or Accord envoyé.
 *  Also matches dynamic `Nème accord` / `Nème proposition d'accord` for N≥2 so
 *  uncapped ordinals are recognized as accord states. */
export function isAccordStatus(s: string): boolean {
  if (typeof s !== 'string') return false;
  if (ACCORD_STATUSES.has(s)) return true;
  return /^\d+ème (?:accord|proposition d'accord)$/.test(s);
}

/** True when the label is the terminal closed state. */
export function isClosedStatus(s: string): boolean {
  return s === 'Accord envoyé';
}

/**
 * The chiffrage phase: the states a dossier only reaches through its garage
 * devis / facture — chiffrage, accords and propositions, envoi, réforme.
 */
export function isChiffragePhaseStatus(s: string): boolean {
  return s === 'Chiffrage en cours' || s === 'Réforme' || isAccordStatus(s);
}

/** The statut a `statut` historique entry recorded (« Statut changé en Réforme » → « Réforme »). */
export function statutOfHistoryEntry(action: string): string {
  const s = String(action ?? '').trim();
  const m = /^Statut changé en (.+)$/.exec(s);
  return (m ? m[1] : s).trim();
}

/**
 * The last statut a dossier had before its chiffrage phase — what it falls
 * back to once its garage devis and facture are all deleted (owner ruling
 * 2026-10-05). `history` is the dossier's `statut` historique, newest first;
 * null when it holds nothing outside the chiffrage phase.
 */
export function statutBeforeChiffrage(history: readonly string[]): string | null {
  for (const action of history) {
    const s = statutOfHistoryEntry(action);
    if (s && !isChiffragePhaseStatus(s)) return s;
  }
  return null;
}

/**
 * The round a chiffreur statut stands for: « Accord » / « Proposition
 * d'accord » → 1, « 3ème accord » → 3, with its kind; null for any other
 * statut (« Accord envoyé » included — it names no round).
 */
export function accordStatutRound(s: string): { kind: 'accord' | 'proposition'; round: number } | null {
  if (s === 'Accord') return { kind: 'accord', round: 1 };
  if (s === "Proposition d'accord") return { kind: 'proposition', round: 1 };
  const m = /^([0-9]+)ème (accord|proposition d'accord)$/.exec(String(s ?? ''));
  if (!m) return null;
  return { kind: m[2] === 'accord' ? 'accord' : 'proposition', round: Number(m[1]) };
}

/**
 * The statut once an accord / proposition document is removed (owner,
 * 2026-10-13: « when an accord is deleted, it falls back to assigné au
 * chiffrage »). The dossier goes back to « Chiffrage en cours » when the
 * removed document is the answer its statut stands for — same kind, same
 * round — or, once « Accord envoyé », the latest round's answer. Removing an
 * older round's document leaves the statut alone: the current answer is still
 * there. Null = unchanged.
 *
 * `highestRemainingRound`: the highest round still holding a received
 * accord / proposition document after the removal (0 when none).
 */
export function statutAfterAccordRemoval(
  current: string,
  removed: { kind: 'accord' | 'proposition'; round: number },
  highestRemainingRound: number,
): string | null {
  const back = deriveStatus({ kind: 'sendToChiffrage' });
  if (current === 'Accord envoyé') return removed.round >= highestRemainingRound ? back : null;
  const stands = accordStatutRound(current);
  if (!stands) return null;
  return stands.kind === removed.kind && stands.round === removed.round ? back : null;
}

/**
 * The statut once the LAST photo of a phase is removed (owner, 2026-10-13):
 * « Planification expertise <phase> » — set by that phase's first photo — goes
 * back to « Planification programmée <phase> ». Any other statut stays: the
 * dossier has moved on, or the statut is about another phase. Null = unchanged.
 */
export function statutAfterPhotoRemoval(current: string, category: 'avant' | 'en_cours' | 'apres'): string | null {
  if (current !== deriveStatus({ kind: 'photo', category })) return null;
  const typeMission = category === 'avant' ? 'Avant' : category === 'en_cours' ? 'En cours' : 'Après';
  return deriveStatus({ kind: 'planification', typeMission });
}

/**
 * True when the ATG (agent de terrain) workflow is considered complete for
 * this dossier. The ATG's in-flight work ends when the dossier has left the
 * planification/chiffrage phase — i.e. the dossier has reached the terminal
 * closed state. Used by workload counts and deadline bars to flag dossiers
 * the ATG no longer needs to act on.
 */
export function isAtgCompletedStatus(s: string): boolean {
  return isClosedStatus(s);
}
