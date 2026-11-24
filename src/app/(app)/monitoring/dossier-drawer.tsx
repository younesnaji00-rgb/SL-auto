'use client';

import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { useT, dateFnsLocale, t as tGlobal } from '@/i18n';
import { ChevronRight, Inbox } from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { EmptyState } from '@/components/ui/empty-state';
// Mobile pass 2026-09-06: the drawer's dossier rows use the phone record-row
// anatomy below md (64 px targets, full-bleed hairlines) instead of 52 px
// hover buttons; ≥ md the original rows are unchanged.
import { useIsPhone } from '@/hooks/use-viewport-class';
import { RecordList, RecordRow } from '@/components/ui/record-row';

import { STEP_LABELS, type DossierForStep, type StepKey } from './funnel';

// Map each funnel step to the dossier-timeline section it belongs in.
// The dossier page renders `<section id="step-N">` with the ids of
// `lib/dossier-steps.ts` (1 mission · 4 visite avant · 6 1er accord ·
// 9 visite en cours · 11 2ème accord · 10 visite après · 7 rapport ·
// 8 honoraires); `#step-N` lands on that section.
const STEP_TO_TIMELINE: Record<StepKey, number> = {
  creation: 1,
  photosAvant: 4,
  accord1er: 6,
  photosEnCours: 9,
  photosApres: 10,
  accord: 11,
  facture: 7,
  rapportValide: 7,
  rapport: 7,
  noteHonoraire: 8,
};

export interface UserLookup {
  byKey: Map<string, string>;
}

const SYSTEM_LABELS: Record<string, string> = {
  system: 'Système',
  'admin-guest': 'Invité (admin)',
};

const resolveUserName = (raw: string | null | undefined, lookup: UserLookup): string => {
  if (!raw) return '—';
  const trimmed = raw.trim();
  if (SYSTEM_LABELS[trimmed]) return tGlobal(SYSTEM_LABELS[trimmed]);
  const direct = lookup.byKey.get(trimmed);
  if (direct) return direct;
  const lower = lookup.byKey.get(trimmed.toLowerCase());
  if (lower) return lower;
  if (trimmed.includes('@')) return trimmed.split('@')[0];
  // Only an unknown uid is shortened, never a name (QA #075).
  if (/^[A-Za-z0-9_-]{20,}$/.test(trimmed)) return `${trimmed.slice(0, 6)}…`;
  return trimmed;
};

const dossierIdentifier = (d: any): string => {
  if (d.refExpert) return d.refExpert;
  if (d.matricule) return d.matricule;
  if (d.assure && typeof d.assure === 'object') {
    const full = `${d.assure.prenom ?? ''} ${d.assure.nom ?? ''}`.trim();
    if (full) return full;
  }
  if (typeof d.assure === 'string' && d.assure) return d.assure;
  return d.id;
};

export function DossierDrawer({
  open,
  onOpenChange,
  step,
  mode,
  rows,
  userLookup,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  step: StepKey | null;
  mode: 'realise' | 'nonRealise' | 'horsDelai';
  rows: DossierForStep[];
  userLookup: UserLookup;
}) {
  const router = useRouter();
  const t = useT();
  const isPhone = useIsPhone();

  const navigate = (id: string) => {
    onOpenChange(false);
    const hash = step ? `#step-${STEP_TO_TIMELINE[step]}` : '';
    router.push(`/dossiers/${id}${hash}`);
  };

  const isNonRealise = mode === 'nonRealise';
  const isHorsDelai = mode === 'horsDelai';
  const stepLabel = step ? t(STEP_LABELS[step]) : t('Dossiers');
  const modeLabel = isNonRealise ? t('non réalisé') : isHorsDelai ? t('hors délai') : t('réalisé');
  const title = step ? `${stepLabel} — ${modeLabel}` : t('Dossiers');

  const description = rows.length === 0
    ? (isNonRealise
        ? t('Aucun dossier en attente sur cette étape.')
        : isHorsDelai
          ? t('Aucun dossier n’est hors délai sur cette étape.')
          : t('Aucun dossier n’a franchi cette étape.'))
    : `${rows.length} ${rows.length > 1 ? t('dossiers') : t('dossier')} ${
        isNonRealise
          ? t('en attente sur cette étape')
          : isHorsDelai
            ? t('hors délai sur cette étape')
            : t('ayant franchi cette étape')
      }.`;

  const emptyDescription = isNonRealise
    ? t('Tous les dossiers en périmètre ont franchi cette étape.')
    : isHorsDelai
      ? t('Tous les dossiers en périmètre sont dans les délais.')
      : t('Aucun dossier n’est encore associé à cette étape.');

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-1">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Inbox />}
              title={t('Aucun dossier')}
              description={emptyDescription}
            />
          ) : isPhone ? (
            <RecordList ariaLabel={title}>
              {rows.map(({ dossier, doneAt, author }) => (
                <RecordRow
                  key={dossier.id}
                  recordId={dossier.id}
                  id={dossierIdentifier(dossier)}
                  figure={
                    !isNonRealise && doneAt
                      ? <span className="tabular-nums">{format(doneAt, 'dd/MM/yyyy', { locale: dateFnsLocale() })}</span>
                      : null
                  }
                  primary={!isNonRealise ? `${t('par')} ${resolveUserName(author, userLookup)}` : undefined}
                  onClick={() => navigate(dossier.id)}
                  ariaLabel={dossierIdentifier(dossier)}
                />
              ))}
            </RecordList>
          ) : (
            rows.map(({ dossier, doneAt, author }) => (
              <button
                key={dossier.id}
                type="button"
                onClick={() => navigate(dossier.id)}
                className="group flex w-full items-center justify-between gap-3 rounded-md p-3 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink">{dossierIdentifier(dossier)}</div>
                  {!isNonRealise && (
                    <div className="t-caption mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{t('par')} {resolveUserName(author, userLookup)}</span>
                      {doneAt && (
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {format(doneAt, 'dd/MM/yyyy HH:mm', { locale: dateFnsLocale() })}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-4 transition-colors group-hover:text-ink" />
              </button>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
