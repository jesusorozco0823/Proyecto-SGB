"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { FilterBar } from '@/components/ui/filter-bar';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Reminder = { id: string; client: string; phone: string | null; service: string; message: string; whatsapp: string | null };

// La hora y el barbero solo llegan dentro del texto del mensaje.
function messageDetails(message: string) {
  const match = / a las (.+?) con (.+)\? Responde en SGB/.exec(message);
  return match ? { time: match[1], barber: match[2] } : null;
}

export default function RemindersPage() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [date, setDate] = useState(tomorrow.toISOString().slice(0, 10));
  const [rows, setRows] = useState<Reminder[]>([]);
  const [showMessages, setShowMessages] = useState(false);

  useEffect(() => {
    apiClient.get<Reminder[]>(`/api/v1/reminders?date=${date}`).then(setRows).catch(() => setRows([]));
  }, [date]);

  const columns: CompactColumn<Reminder>[] = [
    { id: 'time', header: 'Hora', width: '6rem', hideLabelOnMobile: true, cell: (row) => <span className="whitespace-nowrap font-medium tabular-nums">{messageDetails(row.message)?.time ?? '—'}</span> },
    {
      id: 'client',
      header: 'Cliente',
      width: 'minmax(0,1.2fr)',
      hideLabelOnMobile: true,
      cell: (row) => (
        <>
          <span className="block font-medium">{row.client}</span>
          {row.phone && <span className="block text-muted-foreground">{row.phone}</span>}
        </>
      ),
    },
    { id: 'service', header: 'Servicio', cell: (row) => row.service },
    {
      id: 'barber',
      header: showMessages ? 'Mensaje' : 'Barbero',
      width: showMessages ? 'minmax(0,2.5fr)' : 'minmax(0,1.2fr)',
      hideLabelOnMobile: showMessages,
      cell: (row) => <span className="text-muted-foreground">{(!showMessages && messageDetails(row.message)?.barber) || row.message}</span>,
    },
    {
      id: 'action',
      header: 'Acción',
      width: '9.5rem',
      align: 'right',
      hideLabelOnMobile: true,
      cell: (row) => row.whatsapp
        ? <Button asChild variant="secondary" size="sm" className="w-full lg:w-auto"><a href={row.whatsapp} target="_blank" rel="noreferrer">Abrir WhatsApp</a></Button>
        : <span className="text-muted-foreground">Sin celular</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Recordatorios</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Solo las citas que todavía no confirman. Ábreles WhatsApp una vez.</p>
      </div>
      <FilterBar>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Label htmlFor="reminders-date" className="text-sm text-muted-foreground">Día de las citas</Label>
          <Input id="reminders-date" type="date" className="h-10 sm:w-44" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        {rows.length > 0 && (
          <Button type="button" variant="outline" className="h-10 text-sm sm:ml-auto" aria-pressed={showMessages} onClick={() => setShowMessages((current) => !current)}>
            {showMessages ? 'Ocultar mensajes' : 'Ver mensajes completos'}
          </Button>
        )}
      </FilterBar>
      <CompactList label="Recordatorios" items={rows} columns={columns} getKey={(row) => row.id} pageSize={12} resetKey={date} empty="No hay citas para ese día." />
    </div>
  );
}
