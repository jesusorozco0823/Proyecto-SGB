"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Configuración</h1>
        <p className="text-muted-foreground">Ajustes fijos del salón y días festivos.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Ajustes del salón</CardTitle>
          <CardDescription>Almuerzo, abono para apartar la cita, comisión del barbero y umbral de stock.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Minutos de almuerzo</span>
            <Input type="number" min={15} max={120} aria-label="Minutos de almuerzo" value={settings.durationMinutes} onChange={(event) => setSettings({ ...settings, durationMinutes: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Abono para apartar</span>
            <Input type="number" min={0} aria-label="Abono para apartar la cita" value={settings.depositAmount} onChange={(event) => setSettings({ ...settings, depositAmount: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Comisión del barbero (%)</span>
            <Input type="number" min={0} max={100} aria-label="Comisión del barbero" value={settings.commissionPercent} onChange={(event) => setSettings({ ...settings, commissionPercent: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Stock bajo</span>
            <Input type="number" min={0} aria-label="Umbral de stock bajo" value={settings.lowStockThreshold} onChange={(event) => setSettings({ ...settings, lowStockThreshold: event.target.value })} />
          </label>
          <Button className="sm:col-span-2" onClick={() => void saveSettings()}>Guardar ajustes</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Festivos</CardTitle>
          <CardDescription>Un día cerrado no ofrece turnos. Guardarlo quita los turnos abiertos de esa fecha. Quitarlo no los vuelve a crear.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input type="date" aria-label="Fecha del festivo" value={holiday} onChange={(event) => setHoliday(event.target.value)} />
            <Input value={holidayReason} onChange={(event) => setHolidayReason(event.target.value)} placeholder="Motivo del festivo" aria-label="Motivo del festivo" />
            <Button variant="secondary" onClick={() => void saveHoliday()}>Guardar festivo</Button>
          </div>
          {holidays.length === 0 && <p className="text-sm text-muted-foreground">No hay festivos guardados.</p>}
          <ul className="space-y-2">
            {holidays.map((item) => (
              <li key={item.date} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background p-3 text-sm">
                <span>{item.date} · {item.reason}</span>
                <Button type="button" size="sm" variant="ghost" onClick={() => void removeHoliday(item.date)}>Quitar</Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
