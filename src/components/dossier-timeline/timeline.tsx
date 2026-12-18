'use client';

/**
 * Dossier timeline — one long scrollable page of workflow sections (NN/g:
 * preferred over tabs when users need most sections in a session), with a
 * sticky stepper that scroll-spies the active section via IntersectionObserver
 * (USWDS in-page navigation). Clicking a step scrolls to the section and moves
 * focus to its heading.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Lock } from 'lucide-react';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { TimelineBar, StepStamp, StepStatusChip } from './timeline-bar';
import { useCollapsedSteps } from '@/hooks/use-collapsed-steps';
import { usePresence } from '@/hooks/use-presence';
import { DOSSIER_STEP_DEFS, type StepState } from '@/lib/dossier-steps';
import { GOTO_STEP_EVENT, type GotoStepDetail } from '@/lib/step-navigation';
import { StepHeaderSlotContext } from './step-header-slot';

export interface TimelineSectionProps {
  step: StepState;
  position: number;
  children: React.ReactNode;
  collapsed: boolean;
  onToggle: () => void;
  /** The step currently in view (title in full ink). */
  active?: boolean;
  /** Last step — no connecting rail below its medallion. */
  last?: boolean;
  /**
   * Every paper BELOW the first skips layout/paint until it approaches the
   * viewport (mobile-synthesis §7: `content-visibility: auto` with a
   * `contain-intrinsic-size` placeholder so the scrollbar stays honest). The
   * first section is always painted — it is above the fold.
   */
  deferPaint?: boolean;
}

function TimelineSection({ step, position, children, collapsed, onToggle, active = false, last = false, deferPaint = false }: TimelineSectionProps) {
  const t = useT();
  const headingId = `step-${step.id}-heading`;
  const blocked = step.status === 'blocked';
  const done = step.status === 'done';
  // Fold/unfold animates like every other disclosure (200ms grid-track on
  // the standard curve — same gesture as Accordion/Collapsible, owner
  // 2026-09-02); children stay mounted through the collapse so the height
  // has something to animate over, then unmount.
  const { mounted: contentMounted, shown: contentShown } = usePresence(!collapsed && !blocked, 250);
  // The fold wrapper needs `overflow-hidden` only while the grid-rows
  // transition runs; left on permanently it becomes the containing block of
  // every `position: sticky` descendant (the compare pane) and pins them.
  const [foldSettled, setFoldSettled] = useState(!collapsed);
  // Tab strip slot (option B): filled by the step's <StepTabs> while open.
  const [tabsSlot, setTabsSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!contentShown) {
      setFoldSettled(false);
      return;
    }
    const id = window.setTimeout(() => setFoldSettled(true), 260);
    return () => window.clearTimeout(id);
  }, [contentShown]);
  return (
    <section
      id={`step-${step.id}`}
      data-timeline-step={step.id}
      data-status={step.status}
      aria-labelledby={headingId}
      data-active={active || undefined}
      // Step-by-step layout (GOV.UK "step by step" / Material vertical
      // stepper): each step is a paper card set off by a large numbered
      // medallion in a left gutter, joined by a thin rail, with 32 px of
      // canvas between cards. Boundaries come from the rail + whitespace, not
      // from heavy rules (Refactoring UI: separate with space and tone first).
      className="relative scroll-mt-[112px] pb-8 pl-12 last:pb-0 sm:pl-14"
    >
      <div aria-hidden className="absolute bottom-0 left-0 top-2.5 flex w-9 flex-col items-center sm:w-10">
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums ring-4 ring-background',
            done && 'bg-status-success-bg text-status-success-fg shadow-rim',
            step.status === 'in_progress' && 'bg-primary text-primary-foreground shadow-rim-filled',
            step.status === 'todo' && 'bg-card text-ink-3 shadow-[inset_0_0_0_1.5px_hsl(var(--hairline-strong))]',
            blocked && 'bg-card text-ink-4 shadow-[inset_0_0_0_1.5px_hsl(var(--hairline-strong))]',
          )}
        >
          {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : blocked ? <Lock className="h-3.5 w-3.5" /> : position}
        </span>
        {!last && <span className={cn('mt-1.5 w-0.5 flex-1 rounded-full', done ? 'bg-status-success-fg/40' : 'bg-hairline-strong')} />}
      </div>

      <div
        className="paper px-4 py-3"
        // `auto` (not `hidden`): find-in-page, anchor scrolling and
        // `scrollIntoView` still reach a skipped section, which the step
        // navigation depends on.
        style={deferPaint ? { contentVisibility: 'auto', containIntrinsicSize: 'auto 480px' } : undefined}
      >
        {/* With tabs, the strip replaces the title on this row (option B, owner
            2026-12-18): the heading stays for screen readers and focus, the
            status and stamp move to the right, the row carries the hairline. */}
        <div
          className={cn(
            'group/head flex items-center gap-3 transition-[margin] duration-250 ease-standard motion-reduce:transition-none',
            collapsed ? 'mb-0' : 'mb-2',
            'has-[[data-step-tabs]:not(:empty)]:-mx-4 has-[[data-step-tabs]:not(:empty)]:mb-0 has-[[data-step-tabs]:not(:empty)]:border-b has-[[data-step-tabs]:not(:empty)]:border-hairline has-[[data-step-tabs]:not(:empty)]:px-4',
          )}
        >
          <div ref={setTabsSlot} data-step-tabs className="flex min-w-0 shrink-0 self-end empty:hidden" />
          <button
            type="button"
            // A blocked step is not openable (QA bug 008): the header still
            // reads, the lock and the reason say why.
            onClick={blocked ? undefined : onToggle}
            aria-disabled={blocked || undefined}
            aria-expanded={!collapsed && !blocked}
            aria-controls={`step-${step.id}-content`}
            data-tour={`dosd-sec-${step.id}`}
            className={cn(
              '-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              blocked ? 'cursor-not-allowed' : 'hover:bg-muted/50',
            )}
          >
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 group-has-[[data-step-tabs]:not(:empty)]/head:justify-end">
              <span className="t-label sr-only">{t('Étape')} {position}</span>
              <h2 id={headingId} tabIndex={-1} className={cn('outline-none group-has-[[data-step-tabs]:not(:empty)]/head:sr-only', step.status === 'in_progress' || active ? 't-title' : 't-title text-ink-2')}>
                {t(step.longLabel)}
              </h2>
              <StepStatusChip status={step.status} label={step.statusLabel} />
              {step.doneAt && <StepStamp step={step} />}
              {blocked && step.blockedReason && <span className="text-xs text-muted-foreground">{t(step.blockedReason)}</span>}
            </span>
            <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-250 ease-standard motion-reduce:transition-none', collapsed && '-rotate-90')} />
          </button>
        </div>
        <div
          className={cn(
            // `minmax(0,1fr)` + `min-w-0` below: once the fold drops
            // `overflow-hidden` (so the compare pane can stick), the implicit
            // column would otherwise grow to its content's min-content width —
            // a long file name or an unbreakable button pushed the whole step
            // under the « À faire » / « Observations » column (QA 034).
            'grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-250 ease-standard motion-reduce:transition-none',
            contentShown ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div className={cn('min-h-0 min-w-0', !(contentShown && foldSettled) && 'overflow-hidden')}>
            <div id={`step-${step.id}-content`} hidden={!contentMounted} className="space-y-4">
              {contentMounted && <StepHeaderSlotContext.Provider value={tabsSlot}>{children}</StepHeaderSlotContext.Provider>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export interface TimelineProps {
  /** Dossier ID — used to scope per-step localStorage keys for collapse state. */
  dossierId: string;
  /** Steps with computed status (see lib/dossier-steps.ts). */
  steps: StepState[];
  /** Mapping of step id → rendered content for that section. */
  sections: Record<number, React.ReactNode>;
  /** The currently-focused step (controlled). */
  activeStep: number;
  /** Focus mode: hide the steps rail/bar and use the full width. */
  focus?: boolean;
  /** Called when the user clicks a step in the bar OR when scroll auto-detects a new active section. */
  onActiveStepChange: (stepId: number) => void;
  /** Sticky offset of the horizontal bar (px from the top of the scroll container). */
  stickyTop?: number;
}

/**
 * Walk up the DOM to find the nearest scrollable ancestor. The app's scroll
 * container is `<main className="overflow-y-auto">`, not `window`.
 */
function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = el?.parentElement ?? null;
  while (node) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
    node = node.parentElement;
  }
  return null;
}

export function Timeline({ dossierId, steps, sections, activeStep, onActiveStepChange, stickyTop = 48, focus = false }: TimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const suppressRef = useRef(false);
  const stepIds = useMemo(() => steps.map((s) => s.id), [steps]);
  const { isCollapsed, toggle } = useCollapsedSteps(dossierId, stepIds);

  const scrollToStep = useCallback(
    (stepId: number, behavior: ScrollBehavior) => {
      const el = document.getElementById(`step-${stepId}`);
      if (!el) return;
      suppressRef.current = true;
      el.scrollIntoView({ behavior, block: 'start' });
      const heading = document.getElementById(`step-${stepId}-heading`);
      window.setTimeout(() => {
        heading?.focus({ preventScroll: true });
        suppressRef.current = false;
      }, behavior === 'smooth' ? 600 : 80);
    },
    [],
  );

  const handleStepClick = useCallback(
    (stepId: number) => {
      onActiveStepChange(stepId);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      scrollToStep(stepId, reduce ? 'auto' : 'smooth');
    },
    [onActiveStepChange, scrollToStep],
  );

  // External navigation (`gotoStep` from the record bar / context column):
  // unfold the step if it is collapsed, then scroll to it once its content
  // has rendered (two frames: React commit, then layout).
  useEffect(() => {
    const onGoto = (e: Event) => {
      const { dossierId: target, stepId } = (e as CustomEvent<GotoStepDetail>).detail;
      if (target !== dossierId) return;
      if (isCollapsed(stepId)) toggle(stepId);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToStep(stepId, reduce ? 'auto' : 'smooth')));
    };
    window.addEventListener(GOTO_STEP_EVENT, onGoto);
    return () => window.removeEventListener(GOTO_STEP_EVENT, onGoto);
  }, [dossierId, isCollapsed, toggle, scrollToStep]);

  // Scroll-spy: the active step is the last section whose top has passed the
  // sticky bars. IntersectionObserver with a top rootMargin equal to the sticky
  // stack keeps this cheap and layout-safe.
  useEffect(() => {
    if (steps.length === 0) return;
    const first = document.getElementById(`step-${steps[0].id}`);
    const root = findScrollContainer(first);
    const tops = new Map<number, number>();
    const io = new IntersectionObserver(
      (entries) => {
        if (suppressRef.current) return;
        for (const e of entries) {
          const id = Number((e.target as HTMLElement).dataset.timelineStep);
          tops.set(id, e.boundingClientRect.top);
        }
        // Pick the section with the greatest top that is still above the threshold.
        const rootTop = root ? root.getBoundingClientRect().top : 0;
        const threshold = rootTop + stickyTop + 24;
        let best: { id: number; top: number } | null = null;
        for (const s of steps) {
          const el = document.getElementById(`step-${s.id}`);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          if (top <= threshold && (!best || top > best.top)) best = { id: s.id, top };
        }
        const id = best?.id ?? steps[0].id;
        if (id !== activeStep) onActiveStepChange(id);
      },
      { root, rootMargin: `-${stickyTop}px 0px 0px 0px`, threshold: [0, 0.1, 0.5, 1] },
    );
    for (const s of steps) {
      const el = document.getElementById(`step-${s.id}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [steps, activeStep, onActiveStepChange, stickyTop]);

  // Restore the last viewed step on mount.
  const didInitialScrollRef = useRef(false);
  useEffect(() => {
    if (didInitialScrollRef.current) return;
    const el = document.getElementById(`step-${activeStep}`);
    if (el) {
      didInitialScrollRef.current = true;
      suppressRef.current = true;
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
      window.setTimeout(() => { suppressRef.current = false; }, 300);
    }
  }, [activeStep]);

  return (
    <div ref={containerRef} className="w-full">
      {/* Horizontal stepper: sticky under the record bar at every width (user decision: one stepper, the in-content medallion rail is the vertical wayfinding). */}
      <div
        className={cn('sticky z-30 grid transition-[grid-template-rows] duration-300 ease-standard motion-reduce:transition-none', focus ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}
        style={{ top: stickyTop }}
        aria-hidden={focus || undefined}
      >
      {/* « Tout déplier / replier » removed (owner 2026-09-02) — per-step
          chevrons are the only fold control. */}
      <div className={cn('flex min-h-0 items-center glass-bar overflow-hidden border-b transition-opacity ease-standard motion-reduce:transition-none', focus ? 'opacity-0 duration-100' : 'opacity-100 duration-200 delay-100')}>
        <TimelineBar steps={steps} activeId={activeStep} onStepClick={handleStepClick} className="min-w-0 flex-1" />
      </div>
      </div>

      <div
        className={cn(
          'mx-auto px-3 transition-[max-width] duration-300 ease-standard motion-reduce:transition-none sm:px-6',
          focus ? 'max-w-[100%]' : 'max-w-[1280px]',
        )}
      >

        <div className="min-w-0 py-4">
          {steps.map((step, idx) => (
            <TimelineSection key={step.id} step={step} position={idx + 1} collapsed={isCollapsed(step.id)} onToggle={() => toggle(step.id)} active={step.id === activeStep} last={idx === steps.length - 1} deferPaint={idx > 0}>
              {sections[step.id] ?? null}
            </TimelineSection>
          ))}
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use DOSSIER_STEP_DEFS / getStepStatuses from lib/dossier-steps. */
export const DOSSIER_TIMELINE_STEPS = DOSSIER_STEP_DEFS.map(({ id, label, longLabel }) => ({ id, label: longLabel, shortLabel: label }));
