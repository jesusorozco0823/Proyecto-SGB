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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Caja / Finanzas</h1>
        <p className="text-muted-foreground">Corte de caja y desglose de servicios completados.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Rango del corte</CardTitle>
          <CardDescription>Cuenta citas completadas y pedidos pagados entre las dos fechas.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Desde</span>
            <Input type="date" aria-label="Desde" value={from} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Hasta</span>
            <Input type="date" aria-label="Hasta" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
          <Button onClick={() => void load()}>Calcular corte</Button>
        </CardContent>
      </Card>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ingresos del rango</CardTitle>
            <CardDescription>Servicios completados y productos pagados.</CardDescription>
          </CardHeader>
          <CardContent>
            {cash ? (
              <>
                <ChartContainer config={incomeChartConfig} className="mx-auto aspect-square h-[240px] w-full max-w-[280px]">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
                    <Pie data={incomeData} dataKey="value" nameKey="key" innerRadius={58} outerRadius={88} strokeWidth={2}>
                      {incomeData.map((entry) => <Cell key={entry.key} fill={entry.fill} />)}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <p className="mt-3 text-sm text-muted-foreground">
                  {cash.completedServices} servicios · servicios {formatCop(cash.serviceTotal)} · comisión {formatCop(cash.commission)} · productos {formatCop(cash.productTotal)}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{error ? 'No se pudo cargar el corte.' : 'Cargando el corte…'}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Servicios del rango</CardTitle>
            <CardDescription>Ingreso de cada servicio ya completado.</CardDescription>
          </CardHeader>
          <CardContent>
            {serviceData.length > 0 ? (
              <ChartContainer config={serviceChartConfig} className="aspect-[4/3] h-[260px] w-full min-w-0">
                <BarChart data={serviceData} layout="vertical" margin={{ left: 4, right: 12, top: 8 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={88} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="total" fill="hsl(var(--chart-3))" radius={6} />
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
