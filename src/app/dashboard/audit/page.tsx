"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { CompactList, type CompactColumn } from '@/components/ui/compact-list';
import { FilterBar, FilterChips, FilterSearch, FilterSelect } from '@/components/ui/filter-bar';

type Entry = { id: string; at: string; actor: string; action: string; resource: string };

const COLUMNS: CompactColumn<Entry>[] = [
  { id: 'action', header: 'Acción', width: 'minmax(0,1.2fr)', hideLabelOnMobile: true, cell: (row) => <span className="font-medium">{row.action}</span> },
  { id: 'actor', header: 'Persona', width: 'minmax(0,1.3fr)', cell: (row) => row.actor },
  { id: 'resource', header: 'Recurso', width: 'minmax(0,1.2fr)', cell: (row) => row.resource },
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
    const text = `${row.actor} ${row.action} ${row.resource}`.toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
    return matchesQuery && (action === 'todas' || row.action === action);
  });

  const options = actions.map((item) => ({ value: item, label: item === 'todas' ? 'Todas' : item }));
  const ActionFilter = options.length > 5 ? FilterSelect : FilterChips;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold font-headline">Bitácora</h1>
        <p className="text-muted-foreground">Últimas acciones de administración.</p>
      </div>
      <FilterBar>
        <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar persona, acción o recurso" label="Buscar en la bitácora" />
        <ActionFilter label="Filtrar por acción" value={action} options={options} onValueChange={setAction} />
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
