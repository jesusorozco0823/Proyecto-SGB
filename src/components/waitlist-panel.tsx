"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';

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

export function WaitlistPanel({ showBarber, embedded = false, onCountChange }: {
  showBarber: boolean;
  embedded?: boolean;
  onCountChange?: (count: number) => void;
}) {
  const [rows, setRows] = useState<WaitlistRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get<WaitlistRow[]>('/api/v1/waitlist')
      .then((next) => {
        setRows(next);
        setError('');
        onCountChange?.(next.length);
      })
      .catch((caught) => {
        setRows([]);
        setError(caught instanceof Error ? caught.message : 'No se pudo cargar la lista de espera.');
      });
  }, [onCountChange]);

  const description = 'Clientes anotados para un día sin turnos libres.';
  const columns: CompactColumn<WaitlistRow>[] = [
    { id: 'client', header: 'Cliente', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{row.clientName}</span> },
    { id: 'phone', header: 'Celular', width: '8rem', cell: (row) => <span className="text-muted-foreground">{row.clientPhone || '—'}</span> },
    { id: 'service', header: 'Servicio', cell: (row) => row.serviceName },
    ...(showBarber ? [{ id: 'barber', header: 'Barbero', cell: (row: WaitlistRow) => row.barberName }] : []),
    { id: 'date', header: 'Día', width: '8.5rem', cell: (row) => format(new Date(`${row.date}T12:00:00`), "d 'de' MMMM", { locale: es }) },
    { id: 'status', header: 'Estado', width: '7.5rem', cell: (row) => <StatusBadge className="whitespace-nowrap" tone={row.status === 'waiting' ? 'unconfirmed' : 'going'} label={statusLabel(row.status)} /> },
  ];

  const content = (
    <>
      {rows === null && <p className="text-sm text-muted-foreground">Cargando la lista de espera…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {rows && !error && (
        <CompactList
          label="Lista de espera"
          items={rows}
          columns={columns}
          getKey={(row) => row.id}
          pageSize={embedded ? 12 : 5}
          tableFrom="xl"
          className={embedded ? undefined : 'bg-background'}
          empty="Nadie está en la lista de espera."
        />
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{description}</p>
        {content}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="p-4">
        <CardTitle className="text-lg">Lista de espera</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">{content}</CardContent>
    </Card>
  );
}
