"use client";

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { ArrowLeft, Check, CheckCheck, Send } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { FilterSearch } from '@/components/ui/filter-bar';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

type Contact = {
  id: string;
  displayName: string;
  role: 'client' | 'admin' | 'barber' | 'superadmin';
  incoming: number;
  pending: boolean;
};
type ChatLine = { id: string; body: string; mine: boolean; read: boolean; createdAt: string };

const phrases = [
  'Llega 5 minutos antes.',
  'Tu turno quedó listo.',
  'Hoy no hay hueco; te aviso si cancelan.',
];

function bookingLink(body: string) {
  const match = body.match(/(?:^|\n)(\/dashboard\/book\?[A-Za-z0-9=&%._-]{1,180})$/);
  return match?.[1] ?? null;
}

const roleLabel: Record<Contact['role'], string> = {
  client: 'Cliente',
  barber: 'Barbero',
  admin: 'Administrador',
  superadmin: 'Superadministrador',
};

function Messages() {
  const params = useSearchParams();
  const requested = params.get('with');
  const { toast } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selected, setSelected] = useState<string | null>(requested);
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let stopped = false;
    let reported = false;
    const load = async () => {
      try {
        const rows = await apiClient.get<Contact[]>('/api/v1/messages');
        if (!stopped) setContacts(rows);
      } catch (error) {
        if (!stopped && !reported) {
          reported = true;
          toast({
            title: 'No se pudieron cargar las conversaciones',
            description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
            variant: 'destructive',
          });
        }
      }
    };
    void load();
    const timer = window.setInterval(load, 3000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [toast]);

  useEffect(() => {
    if (requested) setSelected(requested);
  }, [requested]);

  useEffect(() => {
    if (!selected) return;
    let stopped = false;
    let reported = false;
    const load = async () => {
      try {
        const result = await apiClient.get<{ messages: ChatLine[] }>(`/api/v1/messages?with=${selected}`);
        if (!stopped) setLines(result.messages);
      } catch (error) {
        if (!stopped && !reported) {
          reported = true;
          setLines([]);
          toast({
            title: 'No se pudo abrir el chat',
            description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
            variant: 'destructive',
          });
        }
      }
    };
    void load();
    const timer = window.setInterval(load, 3000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [selected, toast]);

  const contact = contacts.find((item) => item.id === selected);
  const needle = query.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const visible = needle
    ? contacts.filter((person) => person.displayName.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(needle))
    : contacts;

  const sendText = async (body: string) => {
    if (!selected || !body.trim() || sending) return;
    setSending(true);
    try {
      const saved = await apiClient.post<ChatLine>('/api/v1/messages', { recipientId: selected, body: body.trim() });
      setLines((current) => [...current, saved]);
      setDraft('');
    } catch (error) {
      toast({
        title: 'No se pudo enviar',
        description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:h-[calc(100dvh-7rem)] lg:min-h-[32rem] lg:flex-none">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Mensajes</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Solo los ven quien escribe y quien recibe. Se borran solos a las 24 horas.</p>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
        <div className={`min-h-0 flex-col gap-2 lg:flex ${contact ? 'hidden' : 'flex'}`}>
          <FilterSearch
            className="sm:w-full"
            value={query}
            onValueChange={setQuery}
            placeholder="Buscar por nombre"
            label="Buscar por nombre"
          />
          {contacts.length === 0 && <p className="text-sm text-muted-foreground">Todavía no tienes con quién escribir.</p>}
          {contacts.length > 0 && visible.length === 0 && <p className="text-sm text-muted-foreground">Nadie coincide con ese nombre.</p>}
          <div className="-m-1 min-h-0 space-y-1.5 p-1 lg:flex-1 lg:overflow-y-auto">
            {visible.map((person) => {
              const hot = person.incoming > 0 || person.pending;
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-current={selected === person.id ? 'true' : undefined}
                  onClick={() => setSelected(person.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected === person.id ? 'border-primary bg-secondary' : 'bg-card hover:bg-secondary/60'} ${hot ? 'bg-accent font-semibold ring-1 ring-inset ring-primary' : ''}`}
                >
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-medium">{person.displayName}</span>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {person.incoming > 0 ? 'Mensaje nuevo' : person.pending ? 'Entregado, sin leer' : roleLabel[person.role]}
                    </span>
                  </span>
                  {person.incoming > 0 && (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground">
                      {person.incoming}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <section className={`min-h-0 min-w-0 flex-col rounded-lg border bg-card lg:flex lg:h-auto lg:min-h-0 ${contact ? 'flex h-[calc(100dvh-11.25rem)] min-h-[26rem]' : 'hidden'}`}>
          {!contact && <p className="m-auto p-6 text-sm text-muted-foreground">Elige una persona para empezar.</p>}
          {contact && (
            <>
              <header className="flex items-center gap-2 border-b px-3 py-2.5 lg:px-4">
                <Button type="button" variant="ghost" size="icon" className="h-10 w-10 lg:hidden" aria-label="Volver a los contactos" onClick={() => setSelected(null)}>
                  <ArrowLeft />
                </Button>
                <div className="min-w-0">
                  <p className="break-words font-medium leading-tight">{contact.displayName}</p>
                  <p className="text-sm text-muted-foreground">{roleLabel[contact.role]}</p>
                </div>
              </header>
              {/* La columna invertida mantiene a la vista el mensaje más reciente. */}
              <div
                key={contact.id}
                role="region"
                aria-label={`Conversación con ${contact.displayName}`}
                tabIndex={0}
                className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
              <div className="mb-auto flex flex-col gap-2 p-3 sm:p-4">
                {lines.length === 0 && <p className="text-sm text-muted-foreground">No hay mensajes en las últimas 24 horas.</p>}
                {lines.map((line) => {
                  const link = bookingLink(line.body);
                  const text = link ? line.body.replace(`\n${link}`, '') : line.body;
                  return (
                  <p key={line.id} className={`max-w-[85%] whitespace-pre-line break-words rounded-lg px-3 py-2 text-sm sm:max-w-[70%] ${line.mine && !line.read ? 'ml-auto bg-accent text-accent-foreground ring-1 ring-inset ring-primary' : line.mine ? 'ml-auto bg-primary text-primary-foreground' : 'mr-auto bg-secondary'}`}>
                    {text}
                    {link && (
                      <Link href={link} className="mt-2 block rounded-md bg-background px-3 py-1.5 text-center text-xs font-medium text-foreground">
                        Tomar este turno
                      </Link>
                    )}
                    <span className={`mt-1 flex items-center justify-end gap-1 text-xs ${line.mine && line.read ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                      {format(new Date(line.createdAt), 'h:mm a', { locale: es })}
                      {line.mine && (line.read ? <CheckCheck className="h-3.5 w-3.5 shrink-0" /> : <Check className="h-3.5 w-3.5 shrink-0" />)}
                      {line.mine && (line.read ? 'Leído' : 'Entregado')}
                    </span>
                  </p>
                  );
                })}
              </div>
              </div>
              <div className="flex shrink-0 gap-2 overflow-x-auto border-t px-3 pb-1 pt-3 sm:flex-wrap">
                {phrases.map((phrase) => (
                  <Button key={phrase} type="button" variant="secondary" size="sm" className="h-9 shrink-0" disabled={sending} onClick={() => void sendText(phrase)}>
                    {phrase}
                  </Button>
                ))}
              </div>
              <form
                className="flex items-end gap-2 px-3 pb-3 pt-1"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendText(draft);
                }}
              >
                <Textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Escribe un mensaje"
                  aria-label="Escribe un mensaje"
                  className="max-h-32 min-h-11 resize-none py-2.5 leading-snug [field-sizing:content] sm:text-sm sm:leading-5"
                  rows={1}
                  maxLength={500}
                  disabled={sending}
                />
                <Button type="submit" size="icon" disabled={sending || draft.trim().length === 0} aria-label="Enviar">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando mensajes…</p>}>
      <Messages />
    </Suspense>
  );
}
