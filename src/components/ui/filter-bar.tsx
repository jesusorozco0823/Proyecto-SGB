"use client";

import * as React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type FilterOption<V extends string> = { value: V; label: string };

export function FilterBar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="search"
      className={cn('flex w-full min-w-0 flex-col gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-center', className)}
      {...props}
    />
  );
}

type FilterSearchProps = Omit<React.ComponentProps<'input'>, 'onChange' | 'value' | 'type'> & {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
};

export function FilterSearch({ value, onValueChange, label, className, ...props }: FilterSearchProps) {
  return (
    <div className={cn('relative w-full sm:w-96 sm:shrink-0', className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" aria-label={label} value={value} onChange={(event) => onValueChange(event.target.value)} className="h-10 pl-9" {...props} />
    </div>
  );
}

type FilterChoiceProps<V extends string> = {
  label: string;
  value: V;
  options: readonly FilterOption<V>[];
  onValueChange: (value: V) => void;
  className?: string;
};

/** Para pocas opciones cortas. */
export function FilterChips<V extends string>({ label, value, options, onValueChange, className }: FilterChoiceProps<V>) {
  return (
    <div role="group" aria-label={label} className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          variant={option.value === value ? 'default' : 'outline'}
          aria-pressed={option.value === value}
          className="h-10 px-3 text-sm"
          onClick={() => onValueChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

/** Para muchas opciones o textos largos. */
export function FilterSelect<V extends string>({ label, value, options, onValueChange, className }: FilterChoiceProps<V>) {
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as V)}>
      <SelectTrigger aria-label={label} className={cn('h-10 w-full sm:w-64', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
