'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Cable,
  Clock,
  DollarSign,
  Loader2,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn, formatCurrency } from '@/lib/utils';
import type { BuildThisAutomationPlan } from '@/types';

export interface BuildThisModalProps {
  auditId: string;
  workflowId: string;
  workflowName: string;
  isOpen: boolean;
  onClose: () => void;
}

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; plan: BuildThisAutomationPlan }
  | { status: 'error'; message: string };

export function BuildThisModal({
  auditId,
  workflowId,
  workflowName,
  isOpen,
  onClose,
}: BuildThisModalProps) {
  const [state, setState] = useState<FetchState>({ status: 'idle' });
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // Lazy-load the plan only when the modal first opens. Re-fetch only if a
  // different workflow opens in the same modal session.
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setState({ status: 'loading' });

    fetch(`/api/audit/${auditId}/build-this/${workflowId}`, {
      method: 'GET',
      headers: { accept: 'application/json' },
    })
      .then(async (r) => {
        if (!r.ok) {
          const txt = await r.text().catch(() => '');
          throw new Error(`build-this ${r.status}: ${txt}`);
        }
        return r.json() as Promise<
          | BuildThisAutomationPlan
          | { ok?: boolean; plan?: BuildThisAutomationPlan; error?: string }
        >;
      })
      .then((payload) => {
        if (cancelled) return;
        const plan: BuildThisAutomationPlan | undefined =
          payload && 'architecture' in (payload as object)
            ? (payload as BuildThisAutomationPlan)
            : (payload as { plan?: BuildThisAutomationPlan }).plan;
        if (!plan) {
          setState({
            status: 'error',
            message: 'Could not generate a plan. Try refreshing.',
          });
          return;
        }
        setState({ status: 'ready', plan });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: 'Could not generate a plan. Try refreshing.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, auditId, workflowId]);

  // Esc to close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Body scroll lock + autofocus on the close button so Esc/Enter work nicely.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Defer focus so the dialog has rendered.
    const t = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [isOpen]);

  const onOverlayClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === overlayRef.current) onClose();
    },
    [onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      onClick={onOverlayClick}
      role="presentation"
      className={cn(
        'fixed inset-0 z-50 flex items-start justify-center overflow-y-auto',
        'bg-hourglass-black/45 backdrop-blur-[2px] p-4 md:p-8',
        'animate-fade-in'
      )}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="build-this-title"
        className={cn(
          'relative w-full max-w-3xl rounded-card bg-white shadow-card-hover border border-hourglass-border',
          'mt-8 mb-12 overflow-hidden animate-slide-up'
        )}
      >
        {/* Header */}
        <header className="relative flex items-start justify-between gap-4 border-b border-hourglass-border-soft bg-gradient-to-b from-white to-hourglass-bg/40 px-6 md:px-8 py-5 md:py-6">
          <div className="min-w-0">
            <p className="text-eyebrow uppercase text-hourglass-green">
              Implementation plan
            </p>
            <h2
              id="build-this-title"
              className="mt-2 font-serif text-[24px] md:text-[28px] leading-tight text-hourglass-black"
            >
              Build this — {workflowName}
            </h2>
            <p className="mt-1.5 text-[12.5px] text-hourglass-muted">
              A blueprint generated for this specific workflow.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge tone="green" size="sm" className="whitespace-nowrap">
              <Sparkles className="h-3 w-3" strokeWidth={2.4} />
              Built by Claude Opus 4.7
            </Badge>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close build plan"
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-full text-hourglass-muted',
                'hover:bg-hourglass-bg hover:text-hourglass-black transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40'
              )}
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="max-h-[calc(100vh-220px)] overflow-y-auto px-6 md:px-8 py-6 md:py-7">
          {state.status === 'loading' && <PlanSkeleton />}
          {state.status === 'idle' && <PlanSkeleton />}
          {state.status === 'error' && (
            <PlanError message={state.message} onClose={onClose} />
          )}
          {state.status === 'ready' && <PlanContent plan={state.plan} />}
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between gap-3 border-t border-hourglass-border-soft bg-hourglass-bg/40 px-6 md:px-8 py-3.5">
          <p className="text-[11px] text-hourglass-muted">
            Generated dynamically. Treat as a discussion starter, not a
            commitment.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-pill border border-hourglass-border bg-white px-4 py-2 text-[12.5px] font-medium text-hourglass-black hover:border-hourglass-black/25"
          >
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}

function PlanContent({ plan }: { plan: BuildThisAutomationPlan }) {
  return (
    <div className="space-y-8">
      {/* Summary */}
      <section>
        <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-2">
          Summary
        </p>
        <p className="text-[15.5px] leading-relaxed text-hourglass-body">
          {plan.summary}
        </p>
      </section>

      {/* Stat tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <StatTile
          icon={<Clock className="h-3.5 w-3.5" strokeWidth={2.2} />}
          value={`${plan.estimated_dev_time_days}`}
          unit={plan.estimated_dev_time_days === 1 ? 'day' : 'days'}
          label="Dev time"
        />
        <StatTile
          icon={<DollarSign className="h-3.5 w-3.5" strokeWidth={2.2} />}
          value={formatCurrency(plan.estimated_implementation_cost, {
            compact: true,
          })}
          label="Implementation cost"
        />
        <StatTile
          icon={<Target className="h-3.5 w-3.5" strokeWidth={2.2} />}
          value={plan.first_milestone}
          label="First milestone"
          isMilestone
        />
      </section>

      {/* Architecture */}
      {plan.architecture?.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-[12px] uppercase tracking-wider text-hourglass-muted">
                Architecture
              </p>
              <h3 className="mt-1 font-serif text-[19px] text-hourglass-black leading-tight">
                {plan.architecture.length}-step build
              </h3>
            </div>
          </div>
          <ol className="space-y-3">
            {plan.architecture.map((step) => (
              <li key={step.step}>
                <Card className="border-hourglass-border-soft">
                  <div className="flex gap-4 px-5 py-4">
                    <div className="flex-shrink-0">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green font-mono tabular-nums text-[13px] font-medium">
                        {String(step.step).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <h4 className="font-display font-semibold text-[14.5px] text-hourglass-black leading-snug">
                        {step.title}
                      </h4>
                      <p className="text-[13.5px] leading-relaxed text-hourglass-body">
                        {step.description}
                      </p>
                      {step.tools?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {step.tools.map((tool) => (
                            <Badge key={tool} tone="outline" size="sm">
                              {tool}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* APIs */}
      {plan.apis_required?.length > 0 && (
        <section>
          <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-2.5">
            APIs required
          </p>
          <div className="flex flex-wrap gap-1.5">
            {plan.apis_required.map((api) => (
              <Badge key={api} tone="green" size="sm">
                <Cable className="h-2.5 w-2.5" strokeWidth={2.4} />
                {api}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {/* Data flows */}
      {plan.data_flows?.length > 0 && (
        <section>
          <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-2.5">
            Data flows
          </p>
          <ul className="space-y-2">
            {plan.data_flows.map((flow, i) => (
              <li
                key={`${flow.from}-${flow.to}-${i}`}
                className="flex items-center gap-3 rounded-lg border border-hourglass-border-soft bg-white px-4 py-3"
              >
                <span className="text-[13px] font-medium text-hourglass-black truncate">
                  {flow.from}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-hourglass-green flex-shrink-0"
                  strokeWidth={2.2}
                />
                <span className="text-[13px] font-medium text-hourglass-black truncate">
                  {flow.to}
                </span>
                <span className="ml-auto inline-flex items-center gap-1 rounded-pill bg-hourglass-bg px-2 py-0.5 text-[10.5px] uppercase tracking-wider text-hourglass-muted">
                  <Zap className="h-2.5 w-2.5" strokeWidth={2.4} />
                  {flow.trigger}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Risks */}
      {plan.risks?.length > 0 && (
        <section>
          <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-2.5">
            Risks to watch
          </p>
          <ul className="space-y-2">
            {plan.risks.map((risk, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-lg border border-amber-100 bg-amber-50/60 px-4 py-3"
              >
                <AlertTriangle
                  className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-amber-700"
                  strokeWidth={2.2}
                />
                <p className="text-[13.5px] leading-relaxed text-amber-900">
                  {risk}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function StatTile({
  icon,
  value,
  unit,
  label,
  isMilestone,
}: {
  icon: React.ReactNode;
  value: string;
  unit?: string;
  label: string;
  isMilestone?: boolean;
}) {
  return (
    <div className="rounded-lg border border-hourglass-border-soft bg-hourglass-bg/50 px-4 py-3">
      <div className="flex items-center gap-1.5 text-hourglass-muted">
        {icon}
        <span className="text-[10.5px] uppercase tracking-wider">{label}</span>
      </div>
      <div className="mt-1.5">
        {isMilestone ? (
          <p className="text-[13px] leading-snug text-hourglass-black font-medium">
            {value}
          </p>
        ) : (
          <p className="font-mono tabular-nums text-[20px] leading-none text-hourglass-black">
            {value}
            {unit && (
              <span className="ml-1 text-[12px] text-hourglass-muted font-sans">
                {unit}
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function PlanSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="space-y-2">
        <div className="h-3 w-20 rounded bg-hourglass-border-soft animate-pulse-soft" />
        <div className="h-4 w-full rounded bg-hourglass-border-soft animate-pulse-soft" />
        <div className="h-4 w-4/5 rounded bg-hourglass-border-soft animate-pulse-soft" />
        <div className="h-4 w-3/5 rounded bg-hourglass-border-soft animate-pulse-soft" />
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-20 rounded-lg border border-hourglass-border-soft bg-hourglass-bg/50 animate-pulse-soft"
          />
        ))}
      </div>
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-card border border-hourglass-border-soft animate-pulse-soft"
          />
        ))}
      </div>
      <div className="flex items-center justify-center pt-2">
        <Loader2
          className="h-4 w-4 animate-spin text-hourglass-muted"
          strokeWidth={2.2}
        />
        <span className="ml-2 text-[12.5px] text-hourglass-muted">
          Drafting an implementation plan…
        </span>
      </div>
    </div>
  );
}

function PlanError({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <AlertTriangle className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <h3 className="mt-4 font-serif text-[19px] text-hourglass-black">
        We couldn&apos;t draft that plan
      </h3>
      <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-hourglass-body">
        {message}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 inline-flex items-center gap-1.5 rounded-pill border border-hourglass-border bg-white px-4 py-2 text-[13px] font-medium text-hourglass-black hover:border-hourglass-black/25"
      >
        Close
      </button>
    </div>
  );
}
