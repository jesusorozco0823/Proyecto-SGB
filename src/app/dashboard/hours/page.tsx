"use client";

import { useEffect, useState } from 'react';
import { Clock, Search, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDisplayTime, parseDisplayTime, type DayKey, type WeekSchedule } from '@/server/shared/time/schedule-time';

const DAYS: { key: DayKey; label: string; weekday: number }[] = [
  { key: 'monday', label: 'Lunes', weekday: 1 },
  { key: 'tuesday', label: 'Martes', weekday: 2 },
  { key: 'wednesday', label: 'Miércoles', weekday: 3 },
  { key: 'thursday', label: 'Jueves', weekday: 4 },
  { key: 'friday', label: 'Viernes', weekday: 5 },
  { key: 'saturday', label: 'Sábado', weekday: 6 },
  { key: 'sunday', label: 'Domingo', weekday: 0 },
];

// `block` anula el `flex` del Input compartido para que el icono nativo quede a la derecha.
const TIME_INPUT = 'block h-10 w-full min-w-[8.5rem] rounded-lg bg-card pl-3 pr-3 text-sm text-foreground dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-date-and-time-value]:text-left';

type Plan = { dayOfWeek: number; open: string; close: string; lunchStart: string; lunchEnd: string };
type BarberHours = { id: string; name: string; imageUrl: string; schedule: WeekSchedule; plans: Plan[] };
type Board = { lunchMinutes: number; barbers: BarberHours[] };

function toClock(display: string) {
  const minutes = parseDisplayTime(display);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function fromClock(value: string) {
  if (!value) return '';
  const [hour, minute] = value.split(':').map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return '';
  return formatDisplayTime(hour * 60 + minute);
}

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase();
}

export default function SalonHoursPage() {
  const { role } = useAuth();
  const { toast } = useToast();
  const [board, setBoard] = useState<Board | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [lunch, setLunch] = useState('60');
  const [drafts, setDrafts] = useState<Record<string, WeekSchedule>>({});
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');

  const load = async () => {
    const next = await apiClient.get<Board>('/api/v1/salon-hours');
    setBoard(next);
    setLunch(String(next.lunchMinutes));
    setDrafts(Object.fromEntries(next.barbers.map((barber) => [barber.id, barber.schedule])));
  };

  useEffect(() => {
    if (role !== 'admin') return;
    setStatus('loading');
    load()
      .then(() => setStatus('ready'))
      .catch((error) => {
        setStatus('error');
        toast({ title: 'No se pudo cargar el horario', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' });
      });
  }, [role, toast]);

  const saveLunch = async () => {
    setBusy(true);
    try {
      await apiClient.put('/api/v1/lunch-policy', { durationMinutes: Number(lunch) });
      await load();
      toast({ title: 'Duración del almuerzo guardada' });
    } catch (error) {
      toast({ title: 'No se pudo guardar', description: error instanceof Error ? error.message : 'Revisa los minutos.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const saveSchedule = async (barber: BarberHours) => {
    const schedule = drafts[barber.id];
    setBusy(true);
    try {
      await apiClient.put(`/api/v1/barbers/${barber.id}/schedule`, schedule);
      toast({ title: 'Horario guardado', description: `La jornada de ${barber.name} quedó actualizada.` });
    } catch (error) {
      toast({ title: 'No se pudo guardar el horario', description: error instanceof Error ? error.message : 'Revisa las horas.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const setDay = (barberId: string, key: DayKey, open: boolean, start?: string, end?: string) => {
    setDrafts((current) => {
      const week = current[barberId];
      const previous = week[key];
      return {
        ...current,
        [barberId]: {
          ...week,
          [key]: open
            ? {
                start: start ?? previous?.start ?? '08:00 AM',
                end: end ?? previous?.end ?? '05:00 PM',
              }
            : null,
        },
      };
    });
  };

  const visibleBarbers = (board?.barbers ?? []).filter((barber) => !query.trim() || barber.name.toLowerCase().includes(query.trim().toLowerCase()));
  const activeBarber = visibleBarbers.find((barber) => barber.id === selectedId) ?? visibleBarbers[0];
  const draft = activeBarber ? drafts[activeBarber.id] ?? activeBarber.schedule : null;
  const hasPlans = (activeBarber?.plans.length ?? 0) > 0;
  const gridColumns = hasPlans
    ? 'lg:grid-cols-[minmax(7.75rem,1fr)_9.25rem_9.25rem_minmax(9.25rem,1.3fr)]'
    : 'lg:grid-cols-[minmax(7.75rem,12rem)_9.25rem_9.25rem]';

  return (
    <div className="w-full max-w-7xl space-y-3 sm:space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Horario</h1>
        <p className="text-sm text-muted-foreground sm:text-base">La duración del almuerzo es del salón. Cada barbero elige a qué hora empieza, entre las 11:00 a. m. y las 2:00 p. m.</p>
      </div>

      <Tabs
        value={activeBarber?.id ?? ''}
        onValueChange={setSelectedId}
        className="grid grid-cols-1 items-start gap-3 sm:gap-4 xl:grid-cols-[16.5rem_minmax(0,1fr)]"
      >
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-2 lg:items-stretch xl:grid-cols-1 xl:items-start">
          <Card className="space-y-2.5 p-3 sm:p-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Utensils className="h-4 w-4" />
                </span>
                Almuerzo
              </CardTitle>
              <CardDescription>Entre 15 y 120 minutos. El bloque completo tiene que caber dentro de la jornada.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="sr-only xl:not-sr-only xl:w-16">Duración</span>
                <Input
                  className="h-10 w-20 rounded-lg"
                  type="number"
                  min={15}
                  max={120}
                  aria-label="Duración del almuerzo en minutos"
                  value={lunch}
                  onChange={(event) => setLunch(event.target.value)}
                />
                <span>minutos</span>
              </label>
              <Button type="button" className="h-10 flex-1 rounded-lg px-3 text-sm sm:flex-none sm:px-4 lg:flex-1 xl:basis-full" disabled={busy || status !== 'ready'} onClick={() => void saveLunch()}>
                Guardar almuerzo
              </Button>
            </div>
          </Card>

          {board && board.barbers.length > 0 && (
            <Card className="flex min-w-0 flex-col gap-2 p-3 sm:flex-row sm:items-center sm:p-4 lg:flex-col lg:items-stretch">
              <CardTitle className="sr-only text-lg xl:not-sr-only xl:pb-1">Barberos</CardTitle>
              <div className="relative sm:w-56 sm:shrink-0 lg:w-auto">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-10 rounded-lg pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar barbero" aria-label="Buscar barbero" />
              </div>
              {visibleBarbers.length > 0 && (
                <TabsList
                  aria-label="Barberos"
                  className="-m-1 flex h-auto min-w-0 items-stretch justify-start sm:flex-1 lg:flex-none gap-1.5 overflow-x-auto rounded-lg bg-transparent p-1 xl:max-h-80 xl:flex-col xl:items-stretch xl:overflow-x-hidden xl:overflow-y-auto"
                >
                  {visibleBarbers.map((barber) => {
                    const week = drafts[barber.id] ?? barber.schedule;
                    const openDays = DAYS.filter((day) => week[day.key]).length;
                    return (
                      <TabsTrigger
                        key={barber.id}
                        value={barber.id}
                        className="min-w-[9.5rem] max-w-[15rem] flex-1 shrink-0 justify-start gap-2 rounded-lg border bg-background px-2 py-1.5 text-left text-foreground hover:bg-accent data-[state=active]:border-primary data-[state=active]:bg-secondary sm:flex-none xl:max-w-none xl:py-2"
                      >
                        <Avatar className="hidden h-8 w-8 sm:flex">
                          <AvatarImage src={barber.imageUrl} alt="" />
                          <AvatarFallback className="text-xs">{initials(barber.name)}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="line-clamp-2 whitespace-normal leading-tight sm:block sm:truncate sm:whitespace-nowrap">{barber.name}</span>
                          <span className="block text-xs font-normal text-muted-foreground">
                            {openDays === 1 ? '1 día abierto' : `${openDays} días abiertos`}
                          </span>
                        </span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              )}
            </Card>
          )}
        </div>

        <div className="min-w-0">
          {role === 'admin' && status === 'loading' && <p className="text-sm text-muted-foreground">Cargando horario…</p>}
          {status === 'error' && <p className="text-sm text-muted-foreground">No se pudo cargar el horario. Recarga la página para intentarlo otra vez.</p>}

          {board && board.barbers.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">Todavía no hay barberos.</CardContent>
            </Card>
          )}

          {board && board.barbers.length > 0 && !activeBarber && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">Ningún barbero coincide con la búsqueda.</CardContent>
            </Card>
          )}

          {activeBarber && draft && (
            <TabsContent key={activeBarber.id} value={activeBarber.id} className="mt-0 rounded-lg">
              <Card>
                <CardHeader className="p-3 sm:p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="hidden h-10 w-10 sm:flex">
                      <AvatarImage src={activeBarber.imageUrl} alt={activeBarber.name} />
                      <AvatarFallback>{initials(activeBarber.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 space-y-1">
                      <CardTitle className="text-base leading-tight sm:text-xl">{activeBarber.name}</CardTitle>
                      <CardDescription>
                        {!hasPlans
                          ? 'Aún no cargó la semana. Aquí defines la jornada en la que puede atender.'
                          : 'Semana cargada. La hora de almuerzo es la que eligió al armar los turnos.'}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="px-2 pb-3 sm:px-4 sm:pb-4">
                  <div className="rounded-lg border bg-background">
                    <div aria-hidden="true" className={cn('grid grid-cols-2 gap-x-2 border-b px-2 py-1.5 text-xs font-semibold text-muted-foreground sm:grid-cols-[minmax(7.25rem,1fr)_9rem_9rem] sm:gap-x-3 sm:px-3 sm:text-sm lg:gap-x-2.5', gridColumns)}>
                      <span className="hidden sm:block">Día</span>
                      <span>Apertura</span>
                      <span>Cierre</span>
                      {hasPlans && <span className="hidden lg:block">Almuerzo</span>}
                    </div>
                    <ul className="divide-y">
                      {DAYS.map((day) => {
                        const window = draft[day.key];
                        const plan = activeBarber.plans.find((item) => item.dayOfWeek === day.weekday);
                        const planDiffers = plan && (!window || plan.open !== window.start || plan.close !== window.end);
                        const switchId = `day-${activeBarber.id}-${day.key}`;
                        return (
                          <li
                            key={day.key}
                            className={cn('grid grid-cols-2 items-center gap-x-2 gap-y-1 px-2 py-2 sm:gap-y-1.5 sm:grid-cols-[minmax(7.25rem,1fr)_9rem_9rem] sm:gap-x-3 sm:px-3 lg:gap-x-2.5', gridColumns)}
                          >
                            <label htmlFor={switchId} className="col-span-2 flex min-h-7 cursor-pointer items-center justify-between gap-2 sm:col-span-1 sm:min-h-10 sm:flex-row-reverse sm:justify-end sm:gap-2.5">
                              <span className="flex min-w-0 items-baseline gap-2 sm:flex-col sm:gap-0">
                                <span className="text-sm font-semibold sm:text-base sm:leading-5">{day.label}</span>
                                <span className="text-xs text-muted-foreground">{window ? 'Abre' : 'Cerrado'}</span>
                              </span>
                              <Switch
                                id={switchId}
                                checked={Boolean(window)}
                                aria-label={`Abre el ${day.label}`}
                                onCheckedChange={() => setDay(activeBarber.id, day.key, !window)}
                              />
                            </label>
                            {window ? (
                              <>
                                <Input
                                  className={TIME_INPUT}
                                  type="time"
                                  aria-label={`Apertura del ${day.label}`}
                                  value={toClock(window.start)}
                                  onChange={(event) => {
                                    const start = fromClock(event.target.value);
                                    if (start) setDay(activeBarber.id, day.key, true, start, window.end);
                                  }}
                                />
                                <Input
                                  className={TIME_INPUT}
                                  type="time"
                                  aria-label={`Cierre del ${day.label}`}
                                  value={toClock(window.end)}
                                  onChange={(event) => {
                                    const end = fromClock(event.target.value);
                                    if (end) setDay(activeBarber.id, day.key, true, window.start, end);
                                  }}
                                />
                              </>
                            ) : (
                              <span className="col-span-2 hidden text-sm text-muted-foreground sm:block">No atiende</span>
                            )}
                            {hasPlans && (
                              <div className={cn('col-span-2 flex min-w-0 flex-wrap gap-x-3 gap-y-0.5 text-xs sm:col-start-2 sm:text-sm lg:col-span-1 lg:col-start-auto lg:block', !plan && 'hidden lg:block')}>
                                {plan ? (
                                  <>
                                    <p className="flex items-center gap-1.5 whitespace-nowrap">
                                      <Utensils className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                      <span className="text-muted-foreground lg:sr-only">Almuerzo</span>
                                      {plan.lunchStart} a {plan.lunchEnd}
                                    </p>
                                    {planDiffers && (
                                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        Turnos: {plan.open} a {plan.close}
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-muted-foreground">Sin turnos</span>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </CardContent>
                <CardFooter className="justify-end rounded-b-lg border-t bg-secondary/50 px-3 py-3 sm:px-4">
                  <Button type="button" className="h-10 w-full rounded-lg px-6 text-sm sm:w-auto" disabled={busy} onClick={() => void saveSchedule(activeBarber)}>
                    Guardar horario
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
          )}
        </div>
      </Tabs>
    </div>
  );
}
