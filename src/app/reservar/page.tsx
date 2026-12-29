'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Check, Scissors, User, type LucideIcon } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { ThemeToggle } from '@/components/theme-toggle';
import { RatingStars } from '@/components/ui/rating-stars';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StepWizard } from '@/components/ui/step-wizard';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import { cn } from '@/lib/utils';

type PublicBarber = { id: string; name: string; skills: string[]; rating: number; imageUrl: string };
type Offering = { id: string; name: string; durationMinutes: number; price: number; description: string | null; isSpecial: boolean };
type Turn = { id: string; start: string; end: string; isExtra: boolean };
type TurnResponse = { turns: Turn[]; closed?: boolean; depositAmount?: number };
type Step = 'barber' | 'service' | 'datetime' | 'confirm';

export default function PublicBookingPage() {
  const [step, setStep] = useState<Step>('barber');
  const [barbers, setBarbers] = useState<PublicBarber[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [closedDay, setClosedDay] = useState(false);
  const [depositAmount, setDepositAmount] = useState(0);
  const [selectedBarber, setSelectedBarber] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTurn, setSelectedTurn] = useState<Turn | null>(null);
  const [name, setName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [bookedAmount, setBookedAmount] = useState<number | null>(null);

  useEffect(() => {
    apiClient.get<PublicBarber[]>('/api/v1/public/barbers').then(setBarbers).catch((caught) => {
      setBarbers([]);
      setLoadError(caught instanceof Error ? caught.message : 'No se pudieron cargar los barberos.');
    }).finally(() => setCatalogLoaded(true));
  }, []);

  useEffect(() => {
    if (!selectedBarber) {
      setOfferings([]);
      return;
    }
    apiClient.get<Offering[]>(`/api/v1/public/barbers/${selectedBarber}/services`).then(setOfferings).catch(() => setOfferings([]));
  }, [selectedBarber]);

  useEffect(() => {
    if (!selectedBarber || !selectedService || !selectedDate) {
      setTurns([]);
      return;
    }
    const date = format(selectedDate, 'yyyy-MM-dd');
    apiClient
      .get<TurnResponse>(`/api/v1/public/barbers/${selectedBarber}/turns?date=${date}&serviceId=${selectedService}`)
      .then((result) => {
        setTurns(Array.isArray(result.turns) ? result.turns : []);
        setClosedDay(Boolean(result.closed));
        setDepositAmount(result.depositAmount ?? 0);
      })
      .catch(() => setTurns([]));
  }, [selectedBarber, selectedService, selectedDate]);

  const book = async () => {
    if (!selectedBarber || !selectedService || !selectedTurn) return;
    setError('');
    setBusy(true);
    try {
      const result = await apiClient.post<{ depositAmount: number }>('/api/v1/public/appointments', {
        displayName: name,
        documentNumber,
        phone,
        barberId: selectedBarber,
        barberServiceId: selectedService,
        dayTurnId: selectedTurn.id,
      });
      setBookedAmount(result.depositAmount);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo reservar.');
      setBusy(false);
    }
  };

  const steps: { id: Step; title: string; icon: LucideIcon }[] = [
    { id: 'barber', title: 'Barbero', icon: User },
    { id: 'service', title: 'Servicio', icon: Scissors },
    { id: 'datetime', title: 'Turno', icon: CalendarIcon },
    { id: 'confirm', title: 'Abono', icon: Check },
  ];
  const current = steps.findIndex((item) => item.id === step);
  const identityReady = name.trim().length >= 2 && documentNumber.trim().length >= 5 && phone.trim().length >= 7;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="font-headline text-lg font-bold">SGB Barberías</Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="outline">
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8">
        {bookedAmount !== null ? (
          <div className="space-y-3 rounded-2xl border bg-card p-6">
            <h1 className="font-headline text-2xl font-bold">Cita apartada</h1>
            <p className="text-muted-foreground">
              Quedó pendiente un abono de {formatCop(bookedAmount)}. El salón lo confirma cuando lo reciba.
              Para ver la cita después, entra en Recuperar contraseña con este documento y celular y elige tu clave.
            </p>
            <Button asChild>
              <Link href="/login">Ir al inicio de sesión</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="font-headline text-3xl font-bold">Reservar sin cuenta</h1>
              <p className="text-muted-foreground">Sin registro, la cita solo se aparta con el abono del salón.</p>
            </div>
            <StepWizard
              steps={steps}
              current={current}
              heading={steps[current].title}
              description={
                step === 'confirm'
                  ? 'Deja tus datos. El abono queda pendiente hasta que el salón lo confirme.'
                  : 'Elige barbero, servicio y turno.'
              }
              onBack={() => setStep(steps[current - 1].id)}
              onNext={step === 'confirm' ? book : () => setStep(steps[current + 1].id)}
              nextLabel={step === 'confirm' ? 'Apartar con abono' : 'Siguiente'}
              nextDisabled={
                (step === 'barber' && !selectedBarber)
                || (step === 'service' && !selectedService)
                || (step === 'datetime' && !selectedTurn)
                || (step === 'confirm' && (depositAmount <= 0 || !identityReady))
              }
              busy={busy}
            >
              {step === 'barber' && (
                <div className="space-y-3">
                  {barbers.map((item) => (
                    <button key={item.id} type="button" onClick={() => { setSelectedBarber(item.id); setSelectedService(null); setSelectedTurn(null); }} className={cn('w-full rounded-2xl border bg-card p-4 text-left', selectedBarber === item.id && 'border-primary ring-2 ring-primary')}>
                      <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16"><AvatarImage src={item.imageUrl} /><AvatarFallback>{item.name.charAt(0)}</AvatarFallback></Avatar>
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                            <RatingStars value={item.rating} readOnly size="sm" />
                            <span>{item.rating}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{item.skills.slice(0, 2).join(', ')}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                  {!catalogLoaded ? <p className="text-muted-foreground">Cargando barberos…</p> : loadError ? <p className="text-sm text-destructive">{loadError}</p> : barbers.length === 0 && <p className="text-muted-foreground">Todavía no hay barberos publicados.</p>}
                </div>
              )}
              {step === 'service' && (
                <div className="space-y-3">
                  {offerings.map((item) => (
                    <button key={item.id} type="button" onClick={() => { setSelectedService(item.id); setSelectedTurn(null); }} className={cn('flex w-full items-start justify-between rounded-2xl border bg-card p-4 text-left', selectedService === item.id && 'border-primary ring-2 ring-primary')}>
                      <span>
                        <span className="block font-semibold">{item.name}</span>
                        <span className="block text-sm text-muted-foreground">{item.description || 'Servicio del barbero'}</span>
                      </span>
                      <span className="text-right text-sm text-muted-foreground">{formatCop(item.price)} · {item.durationMinutes} min</span>
                    </button>
                  ))}
                  {offerings.length === 0 && <p className="text-muted-foreground">Este barbero todavía no publicó servicios.</p>}
                </div>
              )}
              {step === 'datetime' && (
                <div className="space-y-4">
                  <Calendar mode="single" selected={selectedDate} onSelect={(date) => { setSelectedDate(date); setSelectedTurn(null); }} className="self-start rounded-md border" disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))} />
                  <div className="space-y-2">
                    {turns.map((turn) => (
                      <Button key={turn.id} type="button" variant={selectedTurn?.id === turn.id ? 'default' : 'outline'} className="h-11 w-full justify-between rounded-2xl" onClick={() => setSelectedTurn(turn)}>
                        <span>{turn.start} a {turn.end}</span>
                        {turn.isExtra ? <span>Extra</span> : null}
                      </Button>
                    ))}
                    {turns.length === 0 && <p className="text-sm text-muted-foreground">{closedDay ? 'Este día está cerrado.' : 'No hay turnos de este servicio en el día elegido.'}</p>}
                  </div>
                </div>
              )}
              {step === 'confirm' && (
                <div className="space-y-4">
                  {depositAmount > 0 ? (
                    <p className="text-sm text-muted-foreground">Esta reserva pide un abono de {formatCop(depositAmount)}. Sin ese abono no se aparta el turno. El salón lo confirma cuando lo reciba.</p>
                  ) : (
                    <p className="text-sm text-destructive">El salón no tiene un abono configurado. Crea una cuenta para reservar.</p>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="guest-name">Nombre</Label>
                    <Input id="guest-name" value={name} onChange={(event) => setName(event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="guest-document">Número de documento</Label>
                    <Input id="guest-document" value={documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="guest-phone">Celular</Label>
                    <Input id="guest-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                </div>
              )}
            </StepWizard>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
