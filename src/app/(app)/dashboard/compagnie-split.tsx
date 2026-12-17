'use client';

/**
 * « Répartition par compagnie » (owner 2026-12-17) — one bar per compagnie,
 * its length the open dossiers, the late part first in the danger colour and
 * the rest in the chart teal. Used by the Direction and Gestionnaire
 * dashboards; the caller decides what « late » means on its page.
 */

import { useT } from '@/i18n';
import { Viz, VizTable } from '@/components/viz';
import type { CompagnieSplitRow } from './analytics';
import { Block, DoneLine } from './ui';

export function CompagnieSplit({
  rows,
  caption,
  className,
  moreHref,
}: {
  rows: CompagnieSplitRow[];
  caption?: string;
  className?: string;
  moreHref?: string;
}) {
  const t = useT();
  const total = rows.reduce((n, r) => n + r.enCours, 0);
  return (
    <Block
      title={t('Répartition par compagnie')}
      caption={caption ?? `${total} ${t('dossiers en cours')}`}
      moreHref={moreHref}
      moreLabel={moreHref ? t('Détail') : undefined}
      className={className}
      bodyClassName="px-5 pb-5"
      dataTour="dash-compagnies"
    >
      {rows.length === 0 ? (
        <DoneLine title={t('Aucun dossier en cours')} />
      ) : (
        <CompagnieBars rows={rows} />
      )}
    </Block>
  );
}

/** The bars and their legend alone — the phone puts them in a PhoneBlock. */
export function CompagnieBars({ rows }: { rows: CompagnieSplitRow[] }) {
  const t = useT();
  const total = rows.reduce((n, r) => n + r.enCours, 0);
  const max = Math.max(1, ...rows.map((r) => r.enCours));
  return (
    <Viz
      className="m-0"
      label={t('Dossiers en cours par compagnie, dont en retard')}
      table={
        <VizTable
          caption={t('Répartition par compagnie')}
          head={[t('Compagnie'), t('En cours'), '%', t('En retard')]}
          rows={rows.map((r) => [r.label, r.enCours, `${Math.round((r.enCours / (total || 1)) * 100)} %`, r.late])}
        />
      }
    >
      <ul className="space-y-3.5">
        {rows.map((r) => {
          const late = Math.min(r.late, r.enCours);
          const onTime = r.enCours - late;
          return (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[13px] font-medium text-ink" title={r.label}>
                  {r.label}
                </span>
                <span className="whitespace-nowrap text-[13px] tabular-nums">
                  <span className="font-semibold text-ink">{r.enCours}</span>
                  <span className="text-ink-3"> · {Math.round((r.enCours / (total || 1)) * 100)} %</span>
                  {late > 0 && <span className="font-medium text-status-danger-fg"> · {late} {t('en retard')}</span>}
                </span>
              </div>
              <div className="mt-1.5 flex h-2.5 gap-0.5" style={{ width: `${(r.enCours / max) * 100}%` }} aria-hidden>
                {late > 0 && <span className="h-full rounded-sm bg-status-danger-fg" style={{ flex: late }} />}
                {onTime > 0 && <span className="h-full rounded-sm bg-chart-1" style={{ flex: onTime }} />}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="t-caption mt-4 flex flex-wrap gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-status-danger-fg" aria-hidden />
          {t('En retard')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-chart-1" aria-hidden />
          {t('Dans les délais')}
        </span>
      </p>
    </Viz>
  );
}
