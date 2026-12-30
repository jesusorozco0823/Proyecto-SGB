"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type Settings = {
  durationMinutes: string;
  depositAmount: string;
  commissionPercent: string;
  lowStockThreshold: string;
};

type Holiday = { date: string; reason: string };

const emptySettings: Settings = {
  durationMinutes: '60',
  depositAmount: '0',
  commissionPercent: '40',
  lowStockThreshold: '5',
};

function holidayLabel(date: string) {
  const parsed = parseISO(date);
  return isValid(parsed) ? format(parsed, "d 'de' MMMM 'de' yyyy", { locale: es }) : date;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [holiday, setHoliday] = useState('');
  const [holidayReason, setHolidayReason] = useState('');

  const loadHolidays = () =>
    apiClient.get<Holiday[]>('/api/v1/holidays').then(setHolidays).catch(() => setHolidays([]));

  useEffect(() => {
    apiClient.get<{ durationMinutes: number; depositAmount: number; commissionPercent: number; lowStockThreshold: number }>('/api/v1/salon-settings')
      .then((policy) => setSettings({
        durationMinutes: String(policy.durationMinutes),
        depositAmount: String(policy.depositAmount),
        commissionPercent: String(policy.commissionPercent),
        lowStockThreshold: String(policy.lowStockThreshold),
      }))
      .catch(() => undefined);
    void loadHolidays();
  }, []);

  const saveSettings = async () => {
    try {
      await apiClient.put('/api/v1/salon-settings', {
        durationMinutes: Number(settings.durationMinutes),
        depositAmount: Number(settings.depositAmount),
        commissionPercent: Number(settings.commissionPercent),
        lowStockThreshold: Number(settings.lowStockThreshold),
      });
      toast({ title: 'Ajustes del salón guardados' });
    } catch (error) {
      toast({
        title: 'No se pudieron guardar los ajustes',
        description: error instanceof Error ? error.message : 'Revisa los valores.',
        variant: 'destructive',
      });
    }
  };

  const saveHoliday = async () => {
    try {
      await apiClient.post('/api/v1/holidays', { date: holiday, reason: holidayReason });
      setHoliday('');
      setHolidayReason('');
      await loadHolidays();
      toast({ title: 'Festivo guardado' });
    } catch (error) {
      toast({
        title: 'No se pudo guardar el festivo',
        description: error instanceof Error ? error.message : 'Revisa la fecha.',
        variant: 'destructive',
      });
    }
  };

  const removeHoliday = async (date: string) => {
    try {
      await apiClient.delete(`/api/v1/holidays/${date}`);
      await loadHolidays();
      toast({ title: 'Festivo quitado', description: 'Los turnos de ese día no se vuelven a crear solos.' });
    } catch (error) {
      toast({
        title: 'No se pudo quitar el festivo',
        description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
        variant: 'destructive',
      });
    }
  };

  const columns: CompactColumn<Holiday>[] = [
    {
      id: 'holiday', header: 'Fecha y motivo', hideLabelOnMobile: true,
      cell: (item) => (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 sm:flex sm:items-baseline sm:gap-3">
            <p className="font-medium sm:w-52 sm:shrink-0">{holidayLabel(item.date)}</p>
            <p className="min-w-0 text-muted-foreground">{item.reason || '—'}</p>
          </div>
          <Button type="button" size="sm" variant="outline" className="shrink-0" aria-label={`Quitar festivo del ${holidayLabel(item.date)}`} onClick={() => void removeHoliday(item.date)}>Quitar</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Configuración</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Ajustes fijos del salón y días festivos.</p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="min-w-0">
          <CardHeader className="p-4">
            <CardTitle className="text-lg">Ajustes del salón</CardTitle>
            <CardDescription>Almuerzo, abono para apartar la cita, comisión del barbero y umbral de stock.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 p-4 pt-0">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex min-w-0 flex-col justify-between gap-1.5 text-sm">
                <span className="font-medium leading-tight">Minutos de almuerzo</span>
                <Input className="h-10" type="number" min={15} max={120} aria-label="Minutos de almuerzo" value={settings.durationMinutes} onChange={(event) => setSettings({ ...settings, durationMinutes: event.target.value })} />
              </label>
              <label className="flex min-w-0 flex-col justify-between gap-1.5 text-sm">
                <span className="font-medium leading-tight">Abono para apartar</span>
                <Input className="h-10" type="number" min={0} aria-label="Abono para apartar la cita" value={settings.depositAmount} onChange={(event) => setSettings({ ...settings, depositAmount: event.target.value })} />
              </label>
              <label className="flex min-w-0 flex-col justify-between gap-1.5 text-sm">
                <span className="font-medium leading-tight">Comisión del barbero (%)</span>
                <Input className="h-10" type="number" min={0} max={100} aria-label="Comisión del barbero" value={settings.commissionPercent} onChange={(event) => setSettings({ ...settings, commissionPercent: event.target.value })} />
              </label>
              <label className="flex min-w-0 flex-col justify-between gap-1.5 text-sm">
                <span className="font-medium leading-tight">Stock bajo</span>
                <Input className="h-10" type="number" min={0} aria-label="Umbral de stock bajo" value={settings.lowStockThreshold} onChange={(event) => setSettings({ ...settings, lowStockThreshold: event.target.value })} />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Los minutos de almuerzo son el mismo ajuste que aparece en <Link href="/dashboard/hours" className="font-medium text-foreground underline underline-offset-2">Horario</Link>.
            </p>
            <Button className="h-10 text-sm" onClick={() => void saveSettings()}>Guardar ajustes</Button>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="p-4">
            <CardTitle className="text-lg">Festivos</CardTitle>
            <CardDescription>Un día cerrado no ofrece turnos. Guardarlo quita los turnos abiertos de esa fecha. Quitarlo no los vuelve a crear.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 p-4 pt-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <label className="grid gap-1.5 text-sm">
                <span className="font-medium leading-tight">Fecha</span>
                <Input type="date" className="h-10 sm:w-44" aria-label="Fecha del festivo" value={holiday} onChange={(event) => setHoliday(event.target.value)} />
              </label>
              <label className="grid min-w-0 flex-1 gap-1.5 text-sm sm:min-w-40">
                <span className="font-medium leading-tight">Motivo</span>
                <Input className="h-10" value={holidayReason} onChange={(event) => setHolidayReason(event.target.value)} placeholder="Motivo del festivo" aria-label="Motivo del festivo" />
              </label>
              <Button variant="secondary" className="h-10 text-sm" onClick={() => void saveHoliday()}>Guardar festivo</Button>
            </div>
            <CompactList
              label="Festivos"
              items={holidays}
              columns={columns}
              getKey={(item) => item.date}
              pageSize={8}
              className="bg-background"
              empty="No hay festivos guardados."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
