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
import { StatusBadge, type StatusTone } from '@/components/ui/status-badge';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { FilterSearch } from '@/components/ui/filter-bar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';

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

const creditStatus: Record<string, { tone: StatusTone; label: string }> = {
  pending_barber: { tone: 'unconfirmed', label: 'Esperando al barbero' },
  barber_rejected: { tone: 'cancelled', label: 'El barbero no aceptó' },
  pending_admin: { tone: 'deposit_pending', label: 'Esperando al administrador' },
  admin_rejected: { tone: 'cancelled', label: 'El administrador no aprobó' },
  active: { tone: 'going', label: 'Cupo activo' },
  closed: { tone: 'neutral', label: 'Cupo cerrado' },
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

const historyColumns: CompactColumn<Appointment>[] = [
  { id: 'service', header: 'Servicio', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{row.services?.map((service) => service.name).join(', ') || 'Cita'}</span> },
  { id: 'when', header: 'Fecha', width: 'minmax(0,1.2fr)', cell: (row) => <span className="text-muted-foreground">{format(new Date(row.datetime), "d MMM yyyy, h:mm a", { locale: es })}</span> },
  { id: 'barber', header: 'Barbero', cell: (row) => row.barber?.name ?? '—' },
  { id: 'status', header: 'Estado', width: '7.75rem', cell: (row) => <StatusBadge className="whitespace-nowrap" tone={row.status} /> },
];

const creditColumns: CompactColumn<Credit>[] = [
  { id: 'kind', header: 'Tipo', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{kindLabel(row.kind)}</span> },
  { id: 'barber', header: 'Barbero', cell: (row) => row.barberName },
  { id: 'remaining', header: 'Disponible', cell: (row) => <span className="text-muted-foreground">{remaining(row)}</span> },
  { id: 'status', header: 'Estado', width: 'minmax(0,1.2fr)', cell: (row) => <StatusBadge tone={creditStatus[row.status]?.tone ?? 'neutral'} label={creditStatus[row.status]?.label ?? row.status} /> },
];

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

  const open = Boolean(card && selected);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Clientes</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Busca un cliente, revisa su ficha y bloquea o desbloquea la cuenta.</p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
        <Card className={cn('min-w-0 space-y-3 p-3', open && 'hidden lg:block')}>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void search();
            }}
          >
            <FilterSearch label="Buscar cliente" className="min-w-0 flex-1 sm:w-auto sm:shrink" value={query} onValueChange={setQuery} placeholder="Nombre, doc. o celular" title="Nombre, documento o celular" />
            <Button type="submit" className="h-10 shrink-0 px-3 text-sm">Buscar</Button>
          </form>
          {hits.length === 0 && <p className="p-3 text-sm text-muted-foreground">No hay clientes con esa búsqueda.</p>}
          {hits.length > 0 && (
            <ul aria-label="Resultados" className="-m-1 space-y-1 p-1 lg:max-h-[max(24rem,calc(100dvh-17rem))] lg:overflow-y-auto">
              {hits.map((hit) => {
                const active = open && selected?.id === hit.id;
                return (
                  <li key={hit.id}>
                    <button
                      type="button"
                      aria-current={active ? 'true' : undefined}
                      onClick={() => void openClient(hit)}
                      className={cn(
                        'flex min-h-14 w-full items-center justify-between gap-2 rounded-lg border border-transparent px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active && 'border-primary bg-secondary hover:bg-secondary',
                      )}
                    >
                      <span className="min-w-0 break-words">
                        <span className="block font-medium">{hit.displayName}</span>
                        {!active && <span className="block text-muted-foreground">{hit.documentNumber}{hit.phone ? ` · ${hit.phone}` : ''}</span>}
                      </span>
                      {hit.blocked && !active && <StatusBadge tone="cancelled" label="Bloqueado" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {!open && (
          <p className="hidden rounded-lg border bg-card p-12 text-center text-sm text-muted-foreground lg:block">Elige un cliente para ver su ficha.</p>
        )}

        {card && selected && (
          <div className="min-w-0 space-y-3">
            <Button type="button" variant="outline" size="sm" className="lg:hidden" onClick={() => { setCard(null); setSelected(null); }}>
              <ArrowLeft />
              Volver a la lista
            </Button>
            <Card>
              <CardHeader className="p-4 pb-3">
                <CardTitle className="break-words text-xl">{card.displayName}</CardTitle>
                <CardDescription>
                  {selected.documentNumber}
                  {card.phone ? ` · ${card.phone}` : ''}
                  {` · ${card.noShowCount} ${card.noShowCount === 1 ? 'inasistencia' : 'inasistencias'}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 p-4 pt-0 xl:flex-row xl:items-center xl:justify-between">
                <p className="min-w-0 break-words text-sm"><span className="text-muted-foreground">Preferencias:</span> {card.preferences.join(', ') || 'sin preferencias'}</p>
                {card.blocked ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="cancelled" label="Bloqueado" />
                    {card.blockReason && <p className="min-w-0 break-words text-sm">{card.blockReason}</p>}
                    <Button variant="secondary" className="h-10 text-sm" onClick={() => void unblock()}>Desbloquear</Button>
                  </div>
                ) : (
                  <div className="flex gap-2 xl:w-96 xl:shrink-0">
                    <Input className="h-10 min-w-0" aria-label="Motivo del bloqueo" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo del bloqueo" />
                    <Button variant="destructive" className="h-10 shrink-0 text-sm" onClick={() => void block()}>Bloquear</Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Tabs defaultValue="history">
              <TabsList className="h-11 rounded-lg border bg-card">
                <TabsTrigger value="history" className="h-full data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Historial ({appointments.length})</TabsTrigger>
                <TabsTrigger value="credit" className="h-full data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Crédito y saldo ({credits.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="history" className="mt-3">
                <CompactList label="Historial de citas" items={appointments} columns={historyColumns} getKey={(row) => row.id} pageSize={8} resetKey={selected.id} tableFrom="xl" empty="Todavía no tiene citas." />
              </TabsContent>
              <TabsContent value="credit" className="mt-3">
                <CompactList label="Crédito y saldo" items={credits} columns={creditColumns} getKey={(row) => row.id} pageSize={8} resetKey={selected.id} tableFrom="xl" empty="Este cliente no tiene crédito visible." />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
}
