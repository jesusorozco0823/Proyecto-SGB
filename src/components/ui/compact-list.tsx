"use client";

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { paginate, type PageSlice } from '@/lib/pagination';
import { Button } from '@/components/ui/button';

export type CompactColumn<T> = {
  id: string;
  header: string;
  cell: (item: T) => React.ReactNode;
  /** Columna de grid en escritorio, por ejemplo `minmax(0,2fr)` o `10rem`. */
  width?: string;
  align?: 'left' | 'right';
  /** Oculta la etiqueta repetida cuando las filas se apilan en pantallas angostas. */
  hideLabelOnMobile?: boolean;
  className?: string;
};

const layouts = {
  lg: {
    header: 'lg:block',
    row: 'lg:grid lg:grid-cols-[var(--compact-columns)] lg:items-center lg:gap-4',
    body: 'lg:min-h-12 lg:py-2',
    cell: 'lg:block',
    label: 'lg:hidden',
    left: 'lg:text-left',
    right: 'lg:text-right',
  },
  xl: {
    header: 'xl:block',
    row: 'xl:grid xl:grid-cols-[var(--compact-columns)] xl:items-center xl:gap-3',
    body: 'xl:min-h-12 xl:py-2',
    cell: 'xl:block',
    label: 'xl:hidden',
    left: 'xl:text-left',
    right: 'xl:text-right',
  },
};

type CompactListProps<T> = {
  items: readonly T[];
  columns: CompactColumn<T>[];
  getKey: (item: T) => string;
  label: string;
  empty?: React.ReactNode;
  pageSize?: number;
  /** Al cambiar este valor se vuelve a la primera página, por ejemplo al filtrar. */
  resetKey?: string;
  className?: string;
  /** Ancho desde el que las filas se muestran como tabla. `xl` sirve para listas con muchas columnas. */
  tableFrom?: keyof typeof layouts;
};

function Pager({ label, slice, goTo, className }: { label: string; slice: PageSlice<unknown>; goTo: (page: number) => void; className?: string }) {
  if (slice.pageCount <= 1) return null;
  return (
    <nav aria-label={`Páginas de ${label}`} className={cn('flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2', className)}>
      <p className="text-sm text-muted-foreground" aria-live="polite">{slice.from}–{slice.to} de {slice.total}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={slice.page === 1} onClick={() => goTo(slice.page - 1)}>
          <ChevronLeft />
          Anterior
        </Button>
        <span className="text-sm tabular-nums text-muted-foreground">{slice.page} / {slice.pageCount}</span>
        <Button type="button" variant="outline" size="sm" disabled={slice.page === slice.pageCount} onClick={() => goTo(slice.page + 1)}>
          Siguiente
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}

export function CompactList<T>({ items, columns, getKey, label, empty, pageSize = 10, resetKey = '', className, tableFrom = 'lg' }: CompactListProps<T>) {
  const [state, setState] = React.useState({ page: 1, resetKey });
  const slice = paginate(items, state.resetKey === resetKey ? state.page : 1, pageSize);
  const goTo = (page: number) => setState({ page, resetKey });
  const template = { '--compact-columns': columns.map((column) => column.width ?? 'minmax(0,1fr)').join(' ') } as React.CSSProperties;
  const layout = layouts[tableFrom];
  const row = layout.row;

  if (items.length === 0) {
    return empty ? <div className={cn('rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground', className)}>{empty}</div> : null;
  }

  return (
    <div className={cn('w-full min-w-0 rounded-lg border bg-card text-card-foreground', className)} style={template}>
      <div role="table" aria-label={label}>
        <div role="rowgroup" className={cn('hidden border-b', layout.header)}>
          <div role="row" className={cn(row, 'px-4 py-2.5 text-sm font-semibold text-muted-foreground')}>
            {columns.map((column) => (
              <div key={column.id} role="columnheader" className={cn('min-w-0', column.align === 'right' && 'text-right')}>{column.header}</div>
            ))}
          </div>
        </div>
        <div role="rowgroup" className="divide-y">
          {slice.items.map((item) => (
            <div key={getKey(item)} role="row" className={cn('flex flex-col gap-1.5 px-4 py-3 text-sm', layout.body, row)}>
              {columns.map((column) => (
                <div
                  key={column.id}
                  role="cell"
                  className={cn('flex min-w-0 items-baseline justify-between gap-3', layout.cell, column.align === 'right' && layout.right, column.className)}
                >
                  <span aria-hidden="true" className={cn('shrink-0 text-muted-foreground', layout.label, column.hideLabelOnMobile && 'hidden')}>{column.header}</span>
                  <div className={cn('min-w-0 break-words', column.hideLabelOnMobile ? 'w-full' : 'text-right', column.align === 'right' ? layout.right : layout.left)}>{column.cell(item)}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Pager label={label} slice={slice} goTo={goTo} />
    </div>
  );
}

type CompactGridProps<T> = Omit<CompactListProps<T>, 'columns' | 'tableFrom'> & {
  render: (item: T) => React.ReactNode;
};

/** Variante en cuadrícula para elementos con texto libre, como opiniones. */
export function CompactGrid<T>({ items, render, getKey, label, empty, pageSize = 9, resetKey = '', className }: CompactGridProps<T>) {
  const [state, setState] = React.useState({ page: 1, resetKey });
  const slice = paginate(items, state.resetKey === resetKey ? state.page : 1, pageSize);

  if (items.length === 0) {
    return empty ? <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">{empty}</div> : null;
  }

  return (
    <div className="space-y-3">
      <ul aria-label={label} className={cn('grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3', className)}>
        {slice.items.map((item) => (
          <li key={getKey(item)} className="flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-4 text-card-foreground">{render(item)}</li>
        ))}
      </ul>
      <Pager label={label} slice={slice} goTo={(page) => setState({ page, resetKey })} className="rounded-lg border bg-card" />
    </div>
  );
}
