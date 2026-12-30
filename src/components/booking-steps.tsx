import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCop } from '@/lib/money';
import { cn } from '@/lib/utils';

export const choiceClass = (selected: boolean) => cn(
  'w-full min-w-0 rounded-lg border bg-background p-3 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  selected && 'border-primary bg-secondary ring-1 ring-primary',
);

export function ServiceChoice({ name, description, price, minutes, selected, onSelect }: {
  name: string;
  description: string;
  price: number;
  minutes: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cn(choiceClass(selected), 'flex items-start justify-between gap-3')}>
      <span className="min-w-0 break-words">
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm text-muted-foreground">{description}</span>
      </span>
      <span className="shrink-0 text-right text-sm tabular-nums">
        <span className="block font-semibold">{formatCop(price)}</span>
        <span className="block text-muted-foreground">{minutes} min</span>
      </span>
    </button>
  );
}

export function TurnPicker({ calendar, date, children }: { calendar: React.ReactNode; date?: Date; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-6">
      <div className="justify-self-center md:justify-self-start">{calendar}</div>
      <div className="min-w-0 space-y-3">
        {date && <h3 className="text-sm font-semibold first-letter:uppercase">{format(date, "EEEE d 'de' MMMM", { locale: es })}</h3>}
        {children}
      </div>
    </div>
  );
}

export function BookingSummary({ barber, service, date, turn, stacked = false }: {
  barber?: string;
  service?: { name: string; price: number; durationMinutes: number };
  date?: Date;
  turn?: { start: string; end: string } | null;
  stacked?: boolean;
}) {
  const items = [
    { label: 'Barbero', value: barber },
    { label: 'Servicio', value: service?.name, detail: service && `${formatCop(service.price)} · ${service.durationMinutes} min` },
    { label: 'Turno', value: date?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), detail: turn && `${turn.start} a ${turn.end}` },
  ];
  return (
    <dl className={cn('grid grid-cols-1 divide-y rounded-lg border bg-background', !stacked && 'sm:grid-cols-3 sm:divide-x sm:divide-y-0')}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0 px-4 py-3">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="break-words font-medium">{item.value}</dd>
          {item.detail && <dd className="text-sm text-muted-foreground">{item.detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
