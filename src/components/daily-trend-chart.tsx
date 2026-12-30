"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';

type Trend = {
  days: 7 | 30;
  points: { date: string; income: number; appointments: number }[];
};

const trendChartConfig = {
  income: { label: 'Ingreso', color: 'hsl(var(--chart-1))' },
  appointments: { label: 'Citas', color: 'hsl(var(--chart-2))' },
  axis: { label: 'Eje', color: 'hsl(var(--chart-3))' },
  grid: { label: 'Guía', color: 'hsl(var(--chart-5))' },
  marker: { label: 'Marca', color: 'hsl(var(--chart-4))' },
} satisfies ChartConfig;

function shortDate(value: string) {
  const [, month, day] = value.split('-');
  return `${day}/${month}`;
}

export function DailyTrendChart({ description }: { description: string }) {
  const [days, setDays] = useState<7 | 30>(7);
  const [trend, setTrend] = useState<Trend | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stopped = false;
    setError('');
    apiClient.get<Trend>(`/api/v1/stats/trend?days=${days}`)
      .then((next) => {
        if (!stopped) setTrend(next);
      })
      .catch((caught) => {
        if (!stopped) {
          setTrend(null);
          setError(caught instanceof Error ? caught.message : 'No se pudo cargar la tendencia.');
        }
      });
    return () => {
      stopped = true;
    };
  }, [days]);

  return (
    <Card className="min-w-0">
      <CardHeader className="gap-3 space-y-0 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="text-lg">Tendencia diaria</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button type="button" size="sm" variant={days === 7 ? 'default' : 'outline'} onClick={() => setDays(7)}>7 días</Button>
          <Button type="button" size="sm" variant={days === 30 ? 'default' : 'outline'} onClick={() => setDays(30)}>30 días</Button>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!error && !trend && <p className="text-sm text-muted-foreground">Cargando la tendencia…</p>}
        {trend && (
          <ChartContainer config={trendChartConfig} className="aspect-[2/1] h-[240px] w-full min-w-0">
            <ComposedChart data={trend.points} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid stroke="hsl(var(--chart-5))" vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickFormatter={shortDate} tick={{ fill: 'hsl(var(--chart-3))', fontSize: 11 }} interval={days === 30 ? 4 : 0} />
              <YAxis yAxisId="income" width={40} tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--chart-3))', fontSize: 11 }} tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} />
              <YAxis yAxisId="appointments" width={28} orientation="right" tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: 'hsl(var(--chart-4))', fontSize: 11 }} />
              <ChartTooltip
                content={(
                  <ChartTooltipContent
                    formatter={(value, name) => (
                      <span>{name === 'income' ? formatCop(Number(value)) : String(value)}</span>
                    )}
                  />
                )}
              />
              <Bar yAxisId="appointments" dataKey="appointments" fill="hsl(var(--chart-2))" radius={4} isAnimationActive={false} />
              <Line yAxisId="income" type="monotone" dataKey="income" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ fill: 'hsl(var(--chart-4))', r: 3 }} isAnimationActive={false} />
            </ComposedChart>
          </ChartContainer>
        )}
        {trend && (
          <p className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="h-0.5 w-4 bg-[hsl(var(--chart-1))]" />Ingreso</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-[hsl(var(--chart-2))]" />Citas</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
