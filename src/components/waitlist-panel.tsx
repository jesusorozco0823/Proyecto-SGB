"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';

export type WaitlistRow = {
  id: string;
  date: string;
  status: 'waiting' | 'notified';
  createdAt: string;
  clientName: string;
  clientPhone: string | null;
  barberName: string;
  serviceName: string;
};

function statusLabel(status: WaitlistRow['status']) {
  return status === 'waiting' ? 'En espera' : 'Ya avisado';
}

export function WaitlistPanel({ showBarber }: { showBarber: boolean }) {
  const [rows, setRows] = useState<WaitlistRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get<WaitlistRow[]>('/api/v1/waitlist')
      .then((next) => {
        setRows(next);
        setError('');
      })
      .catch((caught) => {
        setRows([]);
        setError(caught instanceof Error ? caught.message : 'No se pudo cargar la lista de espera.');
      });
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lista de espera</CardTitle>
        <CardDescription>Clientes anotados para un día sin turnos libres.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows === null && <p className="text-sm text-muted-foreground">Cargando la lista de espera…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {rows && rows.length === 0 && !error && (
          <p className="text-sm text-muted-foreground">Nadie está en la lista de espera.</p>
        )}
        {(rows ?? []).map((row) => (
          <div key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border bg-background p-3 text-sm">
            <div className="min-w-0 space-y-1">
              <p className="font-medium break-words">{row.clientName}</p>
              <p className="text-muted-foreground break-words">
                {row.serviceName}
                {showBarber ? ` · ${row.barberName}` : ''}
                {' · '}
                {format(new Date(`${row.date}T12:00:00`), "d 'de' MMMM", { locale: es })}
              </p>
              {row.clientPhone && <p className="text-muted-foreground">{row.clientPhone}</p>}
            </div>
            <StatusBadge tone={row.status === 'waiting' ? 'unconfirmed' : 'going'} label={statusLabel(row.status)} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
