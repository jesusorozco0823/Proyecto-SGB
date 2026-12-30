"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { FilterBar, FilterChips, FilterSearch, FilterSelect } from '@/components/ui/filter-bar';

type Entry = { id: string; at: string; actor: string; action: string; resource: string };

const ACTION_LABELS: Record<string, string> = {
  'admin.delete': 'Administrador eliminado',
  'appointment.book': 'Cita reservada',
  'appointment.cancel': 'Cita cancelada',
  'appointment.deposit': 'Abono confirmado',
  'appointment.no_show': 'Inasistencia registrada',
  'client.block': 'Cliente bloqueado',
  'client.unblock': 'Cliente desbloqueado',
  'credit.admin_approve': 'Crédito aprobado',
  'credit.admin_reject': 'Crédito rechazado por administración',
  'credit.ask': 'Crédito solicitado',
  'credit.barber_accept': 'Crédito aceptado por el barbero',
  'credit.barber_reject': 'Crédito rechazado por el barbero',
  'credit.close': 'Cupo de crédito cerrado',
  'credit.use': 'Corte cargado a crédito',
  'mfa.recovery': 'Código de recuperación usado',
  'order.pay': 'Pago de pedido confirmado',
  'order.place': 'Pedido creado',
  'order.status': 'Estado de pedido cambiado',
  'password.change': 'Contraseña cambiada',
  'password.recover': 'Contraseña recuperada',
  'password.reset': 'Contraseña restablecida',
  'salon.dayoff': 'Día libre marcado',
  'salon.holiday': 'Festivo agregado',
  'salon.holiday.remove': 'Festivo quitado',
  'salon.settings': 'Configuración actualizada',
};

const actionLabel = (action: string) => ACTION_LABELS[action] ?? action;

const COLUMNS: CompactColumn<Entry>[] = [
  { id: 'action', header: 'Acción', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium" title={row.action}>{actionLabel(row.action)}</span> },
  { id: 'actor', header: 'Persona', width: 'minmax(0,1.3fr)', cell: (row) => row.actor },
  { id: 'resource', header: 'Recurso', width: 'minmax(0,1.2fr)', cell: (row) => <span className="text-muted-foreground">{row.resource}</span> },
  { id: 'at', header: 'Fecha', width: '13rem', cell: (row) => <span className="text-muted-foreground">{new Date(row.at).toLocaleString('es-CO')}</span> },
];

export default function AuditPage() {
  const [rows, setRows] = useState<Entry[]>([]);
  const [query, setQuery] = useState('');
  const [action, setAction] = useState('todas');

  useEffect(() => {
    apiClient.get<Entry[]>('/api/v1/audit').then(setRows).catch(() => setRows([]));
  }, []);

  const actions = ['todas', ...Array.from(new Set(rows.map((row) => row.action)))];
  const visible = rows.filter((row) => {
    const text = `${row.actor} ${row.action} ${actionLabel(row.action)} ${row.resource}`.toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
    return matchesQuery && (action === 'todas' || row.action === action);
  });

  const options = actions.map((item) => ({ value: item, label: item === 'todas' ? 'Todas' : actionLabel(item) }));
  const ActionFilter = options.length > 5 ? FilterSelect : FilterChips;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Bitácora</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Últimas acciones de administración.</p>
      </div>
      <FilterBar>
        <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar persona, acción o recurso" label="Buscar en la bitácora" />
        <ActionFilter label="Filtrar por acción" value={action} options={options} onValueChange={setAction} className={ActionFilter === FilterSelect ? 'sm:w-80' : undefined} />
      </FilterBar>
      <CompactList
        label="Bitácora"
        items={visible}
        columns={COLUMNS}
        getKey={(row) => row.id}
        pageSize={12}
        resetKey={JSON.stringify([query, action])}
        empty={rows.length > 0 ? 'Nada coincide con ese filtro.' : 'Todavía no hay acciones registradas.'}
      />
    </div>
  );
}
