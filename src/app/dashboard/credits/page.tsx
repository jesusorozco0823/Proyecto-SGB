"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuth } from '@/hooks/use-auth';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { FilterChips } from '@/components/ui/filter-bar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { StatusBadge, type StatusTone } from '@/components/ui/status-badge';

type Kind = 'owed' | 'prepaid';
type Measure = 'cuts' | 'budget';
type CreditStatus = 'pending_barber' | 'barber_rejected' | 'pending_admin' | 'admin_rejected' | 'active' | 'closed';

type Chargeable = { id: string; service: string; when: string; price: number };

type Credit = {
  id: string;
  clientName: string;
  barberId: string;
  barberName: string;
  kind: Kind;
  note: string | null;
  status: CreditStatus;
  measure: Measure | null;
  limitCuts: number | null;
  limitAmount: number | null;
  usedCuts: number;
  usedAmount: number;
  chargeable: Chargeable[];
};

type Payload = { barbers: { id: string; name: string }[]; requests: Credit[] };

const statusView: Record<CreditStatus, { tone: StatusTone; label: string }> = {
  pending_barber: { tone: 'unconfirmed', label: 'Esperando al barbero' },
  barber_rejected: { tone: 'cancelled', label: 'El barbero no aceptó' },
  pending_admin: { tone: 'deposit_pending', label: 'Esperando al administrador' },
  admin_rejected: { tone: 'cancelled', label: 'El administrador no aprobó' },
  active: { tone: 'going', label: 'Cupo activo' },
  closed: { tone: 'neutral', label: 'Cupo cerrado' },
};

const groups: { id: Group; label: string; statuses: CreditStatus[] }[] = [
  { id: 'pending', label: 'Pendientes', statuses: ['pending_barber', 'pending_admin'] },
  { id: 'active', label: 'Activos', statuses: ['active'] },
  { id: 'closed', label: 'Cerrados', statuses: ['barber_rejected', 'admin_rejected', 'closed'] },
];

type Group = 'pending' | 'active' | 'closed';

const kindOptions = [
  { value: 'owed', label: 'Fiado / Saldo a favor' },
  { value: 'prepaid', label: 'Paquete / Tiquetera' },
] as const;

const measureOptions = [
  { value: 'cuts', label: 'Cortes' },
  { value: 'budget', label: 'Presupuesto' },
] as const;

function kindLabel(kind: Kind) {
  return kind === 'prepaid' ? 'Paquete / Tiquetera' : 'Fiado / Saldo a favor';
}

function remaining(credit: Credit) {
  if (credit.measure === 'cuts' && credit.limitCuts != null) {
    const left = Math.max(credit.limitCuts - credit.usedCuts, 0);
    return `${left} de ${credit.limitCuts} cortes`;
  }
  if (credit.measure === 'budget' && credit.limitAmount != null) {
    const left = Math.max(credit.limitAmount - credit.usedAmount, 0);
    return `${formatCop(left)} de ${formatCop(credit.limitAmount)}`;
  }
  return '';
}

function fits(credit: Credit, price: number) {
  if (credit.measure === 'cuts' && credit.limitCuts != null) return credit.usedCuts < credit.limitCuts;
  if (credit.measure === 'budget' && credit.limitAmount != null) return credit.usedAmount + price <= credit.limitAmount;
  return false;
}

export default function CreditsPage() {
  const { role } = useAuth();
  const { toast } = useToast();
  const [payload, setPayload] = useState<Payload>({ barbers: [], requests: [] });
  const [barberId, setBarberId] = useState('');
  const [kind, setKind] = useState<Kind>('owed');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [group, setGroup] = useState<Group | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { kind: Kind; measure: Measure; limit: string }>>({});

  const load = async () => {
    const next = await apiClient.get<Payload>('/api/v1/credits');
    setPayload(next);
    setBarberId((current) => current || next.barbers[0]?.id || '');
    setDrafts((current) => {
      const copy = { ...current };
      for (const credit of next.requests) {
        if (!copy[credit.id]) copy[credit.id] = { kind: credit.kind, measure: 'cuts', limit: '' };
      }
      return copy;
    });
  };

  useEffect(() => {
    if (!role) return;
    load().catch((error) => {
      toast({ title: 'No se pudo cargar el crédito', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
    });
  }, [role, toast]);

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      await load();
      toast({ title: success });
    } catch (error) {
      toast({ title: 'No se pudo guardar', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const title = role === 'client' ? 'Crédito' : role === 'barber' ? 'Crédito de tus clientes' : 'Crédito';
  const description = role === 'client'
    ? 'Se lo pides a tu barbero. Si él dice que sí, el administrador define cuántos cortes o cuánto presupuesto te da.'
    : role === 'barber'
      ? 'Si dices que no, el administrador no ve el pedido. Si dices que sí, él define el cupo.'
      : 'Aquí solo llegan los pedidos que el barbero ya aceptó. Tú defines los cortes o el presupuesto.';

  const isAdmin = role === 'admin' || role === 'superadmin';
  const inGroup = (id: Group) => payload.requests.filter((credit) => groups.find((item) => item.id === id)?.statuses.includes(credit.status));
  const activeGroup = group ?? groups.find((item) => inGroup(item.id).length > 0)?.id ?? 'pending';
  const visible = inGroup(activeGroup);
  const credit = visible.find((item) => item.id === selectedId) ?? visible[0];
  const draft = credit ? drafts[credit.id] ?? { kind: credit.kind, measure: 'cuts' as Measure, limit: '' } : null;
  const setDraft = (change: Partial<{ kind: Kind; measure: Measure; limit: string }>) => {
    if (credit && draft) setDrafts((current) => ({ ...current, [credit.id]: { ...draft, ...change } }));
  };
  const nameOf = (item: Credit) => (role === 'client' ? item.barberName : item.clientName);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">{title}</h1>
        <p className="text-sm text-muted-foreground sm:text-base">{description}</p>
      </div>

      <div className={cn('grid grid-cols-1 items-start gap-4', role === 'client' && 'xl:grid-cols-[22rem_minmax(0,1fr)]')}>
        {role === 'client' && (
          <form
            className="min-w-0 space-y-4 rounded-lg border bg-card p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () => apiClient.post('/api/v1/credits', { barberId, kind, note }),
                'Pedido enviado al barbero',
              ).then(() => { setNote(''); setKind('owed'); });
            }}
          >
            <h2 className="text-lg font-semibold">Nuevo pedido</h2>
            <div className="space-y-2">
              <p className="text-sm font-medium">Barbero</p>
              {payload.barbers.length === 0 && <p className="text-sm text-muted-foreground">Cuando tengas una cita con un barbero podrás pedirle crédito.</p>}
              <FilterChips label="Barbero" value={barberId} options={payload.barbers.map((barber) => ({ value: barber.id, label: barber.name }))} onValueChange={setBarberId} className="[&>button]:h-auto [&>button]:min-h-10 [&>button]:whitespace-normal" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Tipo</p>
              <FilterChips<Kind> label="Tipo" value={kind} options={kindOptions} onValueChange={setKind} />
              <p className="text-sm text-muted-foreground">
                {kind === 'prepaid'
                  ? 'Pagas el cupo primero y cada corte se descuenta de ahí.'
                  : 'El administrador te deja un cupo y pagas cuando lo uses.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credit-note" className="text-sm">Nota del pedido</Label>
              <Textarea id="credit-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} placeholder="Una nota corta, si quieres" />
            </div>
            <Button type="submit" className="h-10 w-full text-sm" disabled={busy || !barberId}>Pedir crédito</Button>
          </form>
        )}

        {payload.requests.length === 0 ? (
          <p className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">No hay pedidos de crédito.</p>
        ) : (
          <Tabs value={activeGroup} onValueChange={(value) => setGroup(value as Group)} className="min-w-0">
            <TabsList className="grid h-11 w-full grid-cols-3 rounded-lg border bg-card sm:inline-flex sm:w-auto">
              {groups.map((item) => (
                <TabsTrigger key={item.id} value={item.id} className="h-full px-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:px-4 sm:text-sm">
                  {item.label} ({inGroup(item.id).length})
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={activeGroup} className="mt-3">
              {!credit || !draft ? (
                <p className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">No hay pedidos en este estado.</p>
              ) : (
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
                  <ul aria-label="Pedidos de crédito" className="max-h-64 space-y-1 overflow-y-auto rounded-lg border bg-card p-2 lg:max-h-[max(24rem,calc(100dvh-18rem))]">
                    {visible.map((item) => {
                      const active = item.id === credit.id;
                      const left = remaining(item);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            aria-current={active ? 'true' : undefined}
                            onClick={() => { setGroup(activeGroup); setSelectedId(item.id); }}
                            className={cn(
                              'w-full rounded-lg border border-transparent px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              active && 'border-primary bg-secondary hover:bg-secondary',
                            )}
                          >
                            <span className="block break-words font-medium">{nameOf(item)}</span>
                            <span className="block break-words text-muted-foreground">{kindLabel(item.kind)}{left ? ` · ${left}` : ''}</span>
                            {visible.some((other) => other.status !== item.status) && <span className="block text-xs text-muted-foreground">{statusView[item.status].label}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <Card role="region" aria-label={`Detalle de ${nameOf(credit)}`} className="min-w-0 divide-y">
                    <div className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="break-words text-lg font-semibold">{nameOf(credit)}</h2>
                          {isAdmin && <p className="break-words text-sm text-muted-foreground">Con {credit.barberName}</p>}
                        </div>
                        <StatusBadge tone={statusView[credit.status].tone} label={statusView[credit.status].label} />
                      </div>
                      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-muted-foreground">{isAdmin && credit.status === 'pending_admin' ? 'Tipo solicitado' : 'Tipo'}</dt>
                          <dd className="font-medium">{kindLabel(credit.kind)}</dd>
                        </div>
                        {remaining(credit) && (
                          <div>
                            <dt className="text-muted-foreground">Disponible</dt>
                            <dd className="font-medium tabular-nums">{remaining(credit)}</dd>
                          </div>
                        )}
                        {credit.note && (
                          <div className="sm:col-span-2">
                            <dt className="text-muted-foreground">Nota</dt>
                            <dd className="break-words">{credit.note}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {role === 'barber' && credit.status === 'pending_barber' && (
                      <div className="flex flex-wrap gap-2 p-4">
                        <Button type="button" className="h-10 text-sm" disabled={busy} onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/barber`, { answer: 'accepted' }), 'Aceptaste el pedido')}>Aceptar</Button>
                        <Button type="button" variant="outline" className="h-10 text-sm" disabled={busy} onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/barber`, { answer: 'rejected' }), 'Le dijiste que no')}>No aceptar</Button>
                      </div>
                    )}

                    {isAdmin && credit.status === 'pending_admin' && (
                      <div className="space-y-4 p-4">
                        <h3 className="font-semibold">Definir cupo</h3>
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Tipo de crédito</p>
                          <FilterChips<Kind> label="Tipo de crédito" value={draft.kind} options={kindOptions} onValueChange={(value) => setDraft({ kind: value })} />
                          <p className="text-sm text-muted-foreground">
                            {draft.kind === 'prepaid'
                              ? 'Al aprobar queda registrado que el cliente ya pagó este cupo.'
                              : 'El cliente usa el cupo en fiado y el saldo queda a favor del salón hasta que pague.'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-end gap-4">
                          <div className="space-y-2">
                            <p className="text-sm font-medium leading-none">Medida</p>
                            <FilterChips<Measure> label="Medida" value={draft.measure} options={measureOptions} onValueChange={(value) => setDraft({ measure: value })} />
                          </div>
                          <div className="w-full space-y-2 sm:w-56">
                            <Label htmlFor="credit-limit" className="block text-sm">{draft.measure === 'cuts' ? 'Cantidad de cortes' : 'Presupuesto en pesos'}</Label>
                            <Input
                              id="credit-limit"
                              type="number"
                              inputMode="numeric"
                              min={draft.measure === 'cuts' ? 1 : 1000}
                              step={draft.measure === 'cuts' ? 1 : 1000}
                              placeholder={draft.measure === 'cuts' ? 'Ej. 4' : 'Ej. 100000'}
                              value={draft.limit}
                              onChange={(event) => setDraft({ limit: event.target.value })}
                              className="h-10"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            className="h-10 text-sm"
                            disabled={busy || !draft.limit}
                            onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/decide`, {
                              answer: 'approved',
                              kind: draft.kind,
                              measure: draft.measure,
                              limit: Number(draft.limit),
                            }), 'Cupo aprobado')}
                          >
                            Aprobar cupo
                          </Button>
                          <Button type="button" variant="outline" className="h-10 text-sm" disabled={busy} onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/decide`, { answer: 'rejected' }), 'No aprobaste el crédito')}>No aprobar</Button>
                        </div>
                      </div>
                    )}

                    {(role === 'barber' || isAdmin) && credit.status === 'active' && credit.chargeable.length > 0 && (
                      <div className="p-4">
                        <h3 className="font-semibold">Cargar una cita</h3>
                        <ul className="divide-y">
                          {credit.chargeable.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                              <span className="min-w-0 break-words">
                                <span className="block font-medium">{item.service}</span>
                                <span className="block text-muted-foreground">{format(new Date(item.when), "d 'de' MMMM, h:mm a", { locale: es })} · {formatCop(item.price)}</span>
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                className="shrink-0"
                                disabled={busy || !fits(credit, item.price)}
                                onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/use`, { appointmentId: item.id }), 'Corte cargado al crédito')}
                              >
                                Cargar
                              </Button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {isAdmin && credit.status === 'active' && (
                      <div className="flex justify-end px-4 py-3">
                        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void run(() => apiClient.post(`/api/v1/credits/${credit.id}/close`), 'Cupo cerrado')}>
                          Cerrar cupo
                        </Button>
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
