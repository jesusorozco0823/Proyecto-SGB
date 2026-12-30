"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DollarSign, Scissors } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { Card } from '@/components/ui/card';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { DailyTrendChart } from '@/components/daily-trend-chart';

type MonthCut = {
  completedServices: number;
  serviceTotal: number;
  commission: number;
  commissionPercent: number;
  services: { name: string; count: number; total: number }[];
  cuts: { id: string; when: string; client: string; service: string; price: number }[];
};

function money(value: number) {
  return formatCop(value);
}

function monthRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  const stamp = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { from: stamp(from), to: stamp(today), label: format(from, 'MMMM yyyy', { locale: es }) };
}

const serviceColumns: CompactColumn<MonthCut['services'][number]>[] = [
  { id: 'name', header: 'Servicio', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{row.name}</span> },
  { id: 'count', header: 'Recortes', width: '4.5rem', align: 'right', cell: (row) => <span className="tabular-nums">{row.count}</span> },
  { id: 'total', header: 'Total', width: '6.5rem', align: 'right', cell: (row) => <span className="font-semibold tabular-nums">{money(row.total)}</span> },
];

const cutColumns: CompactColumn<MonthCut['cuts'][number]>[] = [
  { id: 'service', header: 'Servicio', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{row.service}</span> },
  { id: 'client', header: 'Cliente', cell: (row) => row.client },
  { id: 'when', header: 'Fecha', width: '9.5rem', cell: (row) => <span className="text-muted-foreground">{format(new Date(row.when), 'd MMM, h:mm a', { locale: es })}</span> },
  { id: 'price', header: 'Precio', width: '6rem', align: 'right', cell: (row) => <span className="font-semibold tabular-nums">{money(row.price)}</span> },
];

export default function MonthPage() {
  const [report, setReport] = useState<MonthCut | null>(null);
  const [error, setError] = useState('');
  const range = monthRange();

  useEffect(() => {
    apiClient.get<MonthCut>(`/api/v1/cash-cut?from=${range.from}&to=${range.to}`)
      .then(setReport)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'No se pudo cargar el mes.'));
  }, [range.from, range.to]);

  const cards = [
    { title: 'Plata del mes', value: report ? money(report.serviceTotal) : '—', icon: DollarSign },
    { title: 'Tu comisión', value: report ? money(report.commission) : '—', icon: DollarSign },
    { title: 'Recortes', value: report?.completedServices ?? '—', icon: Scissors },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Recortes de {range.label}</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Lo que ya completaste este mes, en plata y por servicio.</p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map((card) => (
          <Card key={card.title} className="flex items-start justify-between gap-2 p-3 last:col-span-2 sm:p-4 sm:last:col-span-1">
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-muted-foreground">{card.title}</h2>
              <p className="text-xl font-bold tabular-nums sm:text-2xl">{card.value}</p>
              {card.title === 'Tu comisión' && report && (
                <p className="text-xs text-muted-foreground">{report.commissionPercent}% de la plata del mes</p>
              )}
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary sm:flex">
              <card.icon className="h-4 w-4" />
            </span>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="min-w-0 space-y-2">
          <h2 className="text-lg font-semibold">Por servicio</h2>
          {report && <CompactList label="Por servicio" items={report.services} columns={serviceColumns} getKey={(row) => row.name} pageSize={6} empty="Este mes todavía no tienes recortes completados." />}
        </section>
        <section className="min-w-0 space-y-2">
          <h2 className="text-lg font-semibold">Cada recorte</h2>
          {report && <CompactList label="Cada recorte" items={report.cuts} columns={cutColumns} getKey={(row) => row.id} pageSize={6} empty="Sin recortes para mostrar." />}
        </section>
      </div>

      <DailyTrendChart description="Tus citas y el ingreso de tus recortes completados, sin productos." />
    </div>
  );
}
