'use client';

/**
 * KPI strip above the dossiers table (owner-approved 2026-09-03; element-specs
 * §6 stat-tile contract — label sentence case, value 24 px Inter 600
 * proportional, whole tile clickable when it applies a filter; exception
 * colour ONLY when there is an exception; no Tremor dependency — the strip
 * is built on the repo's Card/rim tokens so it obeys the glass rules).
 */

import React from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface KpiTile {
  key: string;
  label: string;
  value: number;
  /** One-line caption under the value (real scope, e.g. « statut non envoyé »). */
  caption?: string;
  /** Paint the value with the danger pair — only when the count IS an exception. */
  danger?: boolean;
  /** Marks the tile whose filter is currently applied. */
  active?: boolean;
  onClick: () => void;
}

export function DossierKpiStrip({
  tiles,
  loading,
  dataTour,
}: {
  tiles: KpiTile[];
  loading?: boolean;
  /** Guided-tour anchor (the strip is shared by several list pages). */
  dataTour?: string;
}) {
  return (
    // Phones: 2-up with a 12 px gutter and a 36 px figure (mobile-synthesis
    // §7 — headline count tiles are the page's triage answer, so they get the
    // hero size; ≥ md the strip keeps its 24 px desktop figure).
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" data-tour={dataTour}>
      {tiles.map((t) => (
        <Card
          key={t.key}
          className={cn(
            'p-0 transition-colors',
            t.active && 'ring-1 ring-primary/40',
          )}
        >
          <button
            type="button"
            onClick={t.onClick}
            className="block w-full rounded-[inherit] p-4 text-left hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-pressed={t.active || undefined}
          >
            <span className="t-label block">{t.label}</span>
            {loading ? (
              <Skeleton className="mt-1 h-9 w-16 md:h-7 md:w-14" />
            ) : (
              <span
                className={cn(
                  'mt-0.5 block text-[36px] leading-none md:text-2xl md:leading-tight',
                  'font-semibold tabular-nums',
                  t.danger && t.value > 0 ? 'text-status-danger-fg' : 'text-ink',
                )}
              >
                {t.value}
              </span>
            )}
            {t.caption && <span className="t-caption mt-0.5 block">{t.caption}</span>}
          </button>
        </Card>
      ))}
    </div>
  );
}

export default DossierKpiStrip;

/**
 * One row of filter chips (redesign 2026-12-17) — it replaces both the
 * « À traiter / Tous » tabs and the four counter cards above the table: the
 * same tiles, the same clicks, one line instead of two rows. The count stays
 * on each chip; « En retard » keeps the danger colour for its number only.
 */
export function DossierFilterChips({
  tiles,
  loading,
  dataTour,
  ariaLabel,
  trailing,
}: {
  tiles: KpiTile[];
  loading?: boolean;
  dataTour?: string;
  ariaLabel?: string;
  /** Tools shown at the right end of the tabs row (search, période…). */
  trailing?: React.ReactNode;
}) {
  return (
    // « Poste de travail » look (owner 2026-12-18: « the SLDCEE app's UI is
    // the cleanest »): underlined view tabs with a small count, as in its
    // Dossiers screen — same tiles, same clicks.
    <div className="flex min-w-0 flex-wrap items-end gap-x-3 gap-y-2 border-b border-hairline">
    <div
      className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label={ariaLabel}
      data-tour={dataTour}
    >
      {tiles.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={t.onClick}
          aria-pressed={!!t.active}
          title={t.caption}
          // The guided tour's « À traiter, ou tout » step points here (it
          // pointed at the old tabs); written literally for check:tours.
          data-tour={t.key === 'a-traiter' ? 'dos-scope-tabs' : undefined}
          className={cn(
            'relative -mb-px inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[13px] transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
            t.active ? 'border-primary font-semibold text-ink' : 'border-transparent font-medium text-ink-3 hover:text-ink',
          )}
        >
          {t.label}
          {loading ? (
            <Skeleton className="h-3.5 w-5" />
          ) : (
            <span
              className={cn(
                'rounded-full px-1.5 font-mono text-[11px] tabular-nums leading-[18px]',
                t.danger && t.value > 0
                  ? 'bg-status-danger-bg text-status-danger-fg'
                  : t.active
                    ? 'bg-primary/[.12] text-primary'
                    : 'bg-surface-2 text-ink-3',
              )}
            >
              {t.value}
            </span>
          )}
        </button>
      ))}
    </div>
    {trailing && <div className="ml-auto pb-1.5">{trailing}</div>}
    </div>
  );
}
