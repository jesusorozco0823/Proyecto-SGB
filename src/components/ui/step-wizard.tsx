"use client";

import { Check, ChevronRight, Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export type WizardStep = {
  id: string;
  title: string;
  icon: LucideIcon;
};

type StepWizardProps = {
  steps: WizardStep[];
  current: number;
  heading: string;
  description?: string;
  children: React.ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  backLabel?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  busy?: boolean;
  hideBack?: boolean;
};

export function StepWizard({
  steps,
  current,
  heading,
  description,
  children,
  onBack,
  onNext,
  backLabel = 'Anterior',
  nextLabel = 'Siguiente',
  nextDisabled,
  busy,
  hideBack,
}: StepWizardProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <ol aria-label="Pasos" className="flex items-start gap-1 rounded-lg border bg-card p-2 sm:flex-wrap sm:items-center">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.id} aria-current={active ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-1 sm:flex-none sm:flex-row sm:gap-0">
              <div className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary bg-card text-primary',
                !done && !active && 'border-border bg-secondary text-muted-foreground',
              )}>
                {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span className={cn('max-w-full truncate text-[11px] sm:ml-2 sm:text-sm', (done || active) && 'font-semibold text-foreground', !done && !active && 'text-muted-foreground')}>{step.title}</span>
              {index < steps.length - 1 && <ChevronRight aria-hidden className="mx-1 hidden h-5 w-5 shrink-0 text-muted-foreground sm:block" />}
            </li>
          );
        })}
      </ol>

      <section className="rounded-lg border bg-card p-4 shadow-sm sm:p-5">
        <h2 className="font-headline text-lg font-semibold sm:text-xl">Paso {current + 1}: {heading}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-4">{children}</div>
      </section>

      <div data-wizard-actions className="sticky bottom-2 z-20 flex items-center justify-between gap-3 rounded-lg border bg-card p-2 shadow-md sm:p-3">
        {hideBack || current === 0 ? <span /> : (
          <Button type="button" variant="outline" className="h-11" onClick={onBack} disabled={busy}>{backLabel}</Button>
        )}
        <Button type="button" className="h-11" onClick={onNext} disabled={nextDisabled || busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {nextLabel}
        </Button>
      </div>
    </div>
  );
}
