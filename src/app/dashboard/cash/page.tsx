"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { DailyTrendChart } from '@/components/daily-trend-chart';

type CashCut = {
  serviceTotal: number;
  commission: number;
  productTotal: number;
  completedServices: number;
  services: { name: string; count: number; total: number }[];
};

const incomeChartConfig = {
  servicios: { label: 'Servicios', color: 'hsl(var(--chart-1))' },
  productos: { label: 'Productos', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

const serviceChartConfig = {
  total: { label: 'Ingresos', color: 'hsl(var(--chart-3))' },
} satisfies ChartConfig;

function stamp(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function monthRange() {
  const today = new Date();
  return { from: stamp(new Date(today.getFullYear(), today.getMonth(), 1)), to: stamp(today) };
}

const LABEL_WIDTH = 140;
const LABEL_HEIGHT = 32;

// Texto HTML limitado a dos líneas: el eje SVG recorta los nombres largos por la izquierda.
function ServiceTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const name = String(payload?.value ?? '');
  return (
    <foreignObject x={x - LABEL_WIDTH + 8} y={y - LABEL_HEIGHT / 2} width={LABEL_WIDTH - 8} height={LABEL_HEIGHT}>
      <div title={name} className="flex h-full items-center justify-end text-right text-xs leading-4 text-muted-foreground">
        <span className="line-clamp-2 break-words">{name}</span>
      </div>
    </foreignObject>
  );
}

export default function CashPage() {
  const initial = monthRange();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [cash, setCash] = useState<CashCut | null>(null);
  const [error, setError] = useState('');

  const load = (rangeFrom = from, rangeTo = to) => {
    setError('');
    return apiClient.get<CashCut>(`/api/v1/cash-cut?from=${rangeFrom}&to=${rangeTo}`)
      .then(setCash)
      .catch((caught) => {
        setCash(null);
        setError(caught instanceof Error ? caught.message : 'No se pudo calcular el corte.');
      });
  };

  useEffect(() => {
    void load(initial.from, initial.to);
  }, [initial.from, initial.to]);

  const incomeData = cash ? [
    { key: 'servicios', name: 'Servicios', value: cash.serviceTotal, fill: 'hsl(var(--chart-1))' },
    { key: 'productos', name: 'Productos', value: cash.productTotal, fill: 'hsl(var(--chart-2))' },
  ] : [];
  const serviceData = (cash?.services ?? []).map((service) => ({ name: service.name, total: service.total, count: service.count }));

  const totals = cash ? [
    { label: 'Servicios', value: formatCop(cash.serviceTotal), color: 'bg-[hsl(var(--chart-1))]' },
    { label: 'Productos', value: formatCop(cash.productTotal), color: 'bg-[hsl(var(--chart-2))]' },
    { label: 'Comisión', value: formatCop(cash.commission) },
    { label: 'Servicios completados', value: String(cash.completedServices) },
  ] : [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Caja / Finanzas</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Corte de caja y desglose de servicios completados.</p>
      </div>
      <section aria-labelledby="cash-range" className="flex flex-col gap-3 rounded-lg border bg-card p-3 xl:flex-row xl:items-center">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <h2 id="cash-range" className="text-sm font-semibold">Rango del corte</h2>
          <label className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2">
            <span className="text-muted-foreground">Desde</span>
            <Input type="date" aria-label="Desde" className="h-10 sm:w-44" value={from} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2">
            <span className="text-muted-foreground">Hasta</span>
            <Input type="date" aria-label="Hasta" className="h-10 sm:w-44" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
          <Button className="h-10 text-sm" onClick={() => void load()}>Calcular corte</Button>
        </div>
        <p className="text-sm text-muted-foreground xl:ml-auto">Cuenta citas completadas y pedidos pagados entre las dos fechas.</p>
      </section>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="p-4">
            <CardTitle className="text-lg">Ingresos del rango</CardTitle>
            <CardDescription>Servicios completados y productos pagados.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {cash ? (
              <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
                <ChartContainer config={incomeChartConfig} className="aspect-square h-[200px] w-[200px] shrink-0">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
                    <Pie data={incomeData} dataKey="value" nameKey="key" innerRadius={58} outerRadius={88} strokeWidth={2}>
                      {incomeData.map((entry) => <Cell key={entry.key} fill={entry.fill} />)}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <dl className="w-full min-w-0 flex-1 divide-y">
                  {totals.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span aria-hidden className={`h-3 w-3 shrink-0 rounded-sm ${item.color ?? ''}`} />
                        {item.label}
                      </dt>
                      <dd className="text-lg font-semibold tabular-nums">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{error ? 'No se pudo cargar el corte.' : 'Cargando el corte…'}</p>
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="p-4">
            <CardTitle className="text-lg">Servicios del rango</CardTitle>
            <CardDescription>Ingreso de cada servicio ya completado.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {serviceData.length > 0 ? (
              <ChartContainer config={serviceChartConfig} className="aspect-auto w-full min-w-0" style={{ height: Math.max(200, serviceData.length * 40 + 40) }}>
                <BarChart data={serviceData} layout="vertical" margin={{ left: 4, right: 12, top: 8 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} minTickGap={12} tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={LABEL_WIDTH} interval={0} tick={<ServiceTick />} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="total" fill="hsl(var(--chart-3))" radius={6} maxBarSize={40} />
                </BarChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">{cash ? 'En este rango todavía no hay servicios completados.' : 'No se pudo cargar el desglose de servicios.'}</p>
            )}
          </CardContent>
        </Card>
      </div>
      <DailyTrendChart description="Ingreso y citas de cada día. El ingreso suma servicios completados y pedidos pagados." />
    </div>
  );
}
