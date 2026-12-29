"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { useToast } from '@/hooks/use-toast';
import type { Appointment } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';

type ClientHit = {
  id: string;
  displayName: string;
  documentNumber: string;
  phone: string | null;
  blocked: boolean;
};

type ClientCard = {
  id: string;
  displayName: string;
  phone: string | null;
  preferences: string[];
  blocked: boolean;
  blockReason: string | null;
  noShowCount: number;
  visits: { id: string; when: string; status: string; barber: string; service: string }[];
};

type Credit = {
  id: string;
  clientId: string;
  barberName: string;
  kind: 'owed' | 'prepaid';
  status: string;
  measure: 'cuts' | 'budget' | null;
  limitCuts: number | null;
  limitAmount: number | null;
  usedCuts: number;
  usedAmount: number;
};

function kindLabel(kind: Credit['kind']) {
  return kind === 'prepaid' ? 'Paquete / Tiquetera' : 'Fiado / Saldo a favor';
}

function remaining(credit: Credit) {
  if (credit.measure === 'cuts' && credit.limitCuts != null) {
    return `${Math.max(credit.limitCuts - credit.usedCuts, 0)} de ${credit.limitCuts} cortes`;
  }
  if (credit.measure === 'budget' && credit.limitAmount != null) {
    return `${formatCop(Math.max(credit.limitAmount - credit.usedAmount, 0))} de ${formatCop(credit.limitAmount)}`;
  }
  return 'Sin cupo definido';
}

export default function ClientsPage() {
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<ClientHit[]>([]);
  const [selected, setSelected] = useState<ClientHit | null>(null);
  const [card, setCard] = useState<ClientCard | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [reason, setReason] = useState('');

  const search = (value = query) =>
    apiClient.get<ClientHit[]>(`/api/v1/clients?q=${encodeURIComponent(value.trim())}`)
      .then(setHits)
      .catch((error) => {
        setHits([]);
        toast({ title: 'No se pudo buscar', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
      });

  useEffect(() => {
    void search('');
    // Lista inicial de clientes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openClient = async (hit: ClientHit) => {
    setSelected(hit);
    setReason('');
    try {
      const [nextCard, rows, creditPayload] = await Promise.all([
        apiClient.get<ClientCard>(`/api/v1/clients/${hit.id}/card`),
        apiClient.get<Appointment[]>('/api/v1/appointments'),
        apiClient.get<{ requests: Credit[] }>('/api/v1/credits'),
      ]);
      setCard(nextCard);
      setAppointments(rows.filter((row) => row.userId === hit.id || row.client?.id === hit.id));
      setCredits(creditPayload.requests.filter((credit) => credit.clientId === hit.id));
    } catch (error) {
      setCard(null);
      toast({ title: 'No se pudo abrir la ficha', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
    }
  };

  const block = async () => {
    if (!selected) return;
    try {
      await apiClient.post(`/api/v1/clients/${selected.id}/card`, { reason });
      toast({ title: 'Cliente bloqueado' });
      await search();
      await openClient({ ...selected, blocked: true });
    } catch (error) {
      toast({ title: 'No se pudo bloquear', description: error instanceof Error ? error.message : 'El motivo debe tener entre 2 y 120 caracteres.', variant: 'destructive' });
    }
  };

  const unblock = async () => {
    if (!selected) return;
    try {
      await apiClient.delete(`/api/v1/clients/${selected.id}/card`);
      toast({ title: 'Cliente desbloqueado' });
      await search();
      await openClient({ ...selected, blocked: false });
    } catch (error) {
      toast({ title: 'No se pudo desbloquear', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Clientes</h1>
        <p className="text-muted-foreground">Busca un cliente, revisa su ficha y bloquea o desbloquea la cuenta.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Buscar</CardTitle>
          <CardDescription>Nombre, documento o celular.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              void search();
            }}
          >
            <Input aria-label="Buscar cliente" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre, documento o celular" />
            <Button type="submit">Buscar</Button>
          </form>
          {hits.length === 0 && <p className="text-sm text-muted-foreground">No hay clientes con esa búsqueda.</p>}
          <ul className="space-y-2">
            {hits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => void openClient(hit)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background p-3 text-left text-sm hover:border-primary"
                >
                  <span>
                    <span className="font-medium">{hit.displayName}</span>
                    <span className="block text-muted-foreground">{hit.documentNumber}{hit.phone ? ` · ${hit.phone}` : ''}</span>
                  </span>
                  {hit.blocked && <StatusBadge tone="cancelled" label="Bloqueado" />}
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {card && selected && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{card.displayName}</CardTitle>
              <CardDescription>
                {selected.documentNumber}
                {card.phone ? ` · ${card.phone}` : ''}
                {` · ${card.noShowCount} inasistencias`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">Preferencias: {card.preferences.join(', ') || 'sin preferencias'}</p>
              {card.blocked ? (
                <div className="space-y-3">
                  <p className="text-sm">Bloqueado{card.blockReason ? `: ${card.blockReason}` : '.'}</p>
                  <Button variant="secondary" onClick={() => void unblock()}>Desbloquear</Button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Input aria-label="Motivo del bloqueo" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo del bloqueo" />
                  <Button variant="destructive" onClick={() => void block()}>Bloquear</Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Crédito y saldo</CardTitle>
              <CardDescription>Cupos que el administrador ya puede ver.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {credits.length === 0 && <p className="text-sm text-muted-foreground">Este cliente no tiene crédito visible.</p>}
              {credits.map((credit) => (
                <div key={credit.id} className="rounded-2xl border bg-background p-3 text-sm">
                  <p className="font-medium">{kindLabel(credit.kind)} · {credit.barberName}</p>
                  <p className="text-muted-foreground">{remaining(credit)} · {credit.status === 'active' ? 'activo' : credit.status}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historial de citas</CardTitle>
              <CardDescription>Citas de este cliente en el salón.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {appointments.length === 0 && <p className="text-sm text-muted-foreground">Todavía no tiene citas.</p>}
              {appointments.map((appointment) => (
                <div key={appointment.id} className="rounded-2xl border bg-background p-3 text-sm">
                  <p className="font-medium">{appointment.services?.map((service) => service.name).join(', ') || 'Cita'}</p>
                  <p className="text-muted-foreground">
                    {format(new Date(appointment.datetime), "d 'de' MMMM yyyy, h:mm a", { locale: es })}
                    {appointment.barber ? ` · ${appointment.barber.name}` : ''}
                    {` · ${appointment.status}`}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
