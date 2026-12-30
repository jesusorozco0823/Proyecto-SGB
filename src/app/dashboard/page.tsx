
"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, CalendarClock, Users, Warehouse, Scissors, DollarSign, Clock, Settings, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from 'next/link';
import { apiClient } from "@/lib/api-client";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { formatCop } from "@/lib/money";
import { WaitlistPanel } from "@/components/waitlist-panel";
import type { Appointment } from "@/lib/types";

function money(value: number) {
    return formatCop(value);
}

type AdminStats = { role: 'admin'; appointmentsToday: number; weeklyRevenue: number; newClients: number; lowStock: number };
type BarberStats = { role: 'barber'; appointmentsToday: number; appointmentsWeek: number; weeklyRevenue: number };

function dayKey(value: Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}
type ClientStats = {
    role: 'client';
    nextAppointment: { datetime: string; barberName: string; serviceNames: string[] } | null;
    history: { datetime: string; barberName: string; serviceNames: string[] }[];
};

function PageHeading({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div>
            <h1 className="text-2xl font-bold font-headline sm:text-3xl">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground sm:text-base">{subtitle}</p>}
        </div>
    );
}

function StatCards({ cards }: { cards: { title: string; value: ReactNode; icon: LucideIcon }[] }) {
    return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4">
            {cards.map(stat => (
                <Card key={stat.title} className="flex min-w-0 items-center gap-3 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 sm:max-xl:hidden items-center justify-center rounded-lg bg-secondary text-primary"><stat.icon className="h-4 w-4" /></span>
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-start sm:gap-0.5">
                        <h2 className="text-sm font-medium text-muted-foreground">{stat.title}</h2>
                        <div className="text-xl font-bold tabular-nums xl:text-2xl">{stat.value}</div>
                    </div>
                </Card>
            ))}
        </div>
    );
}

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <Card className="min-w-0">
            <CardHeader className="p-4">
                <CardTitle className="text-lg">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">{children}</CardContent>
        </Card>
    );
}

function QuickActions({ description, actions }: { description: string; actions: { href: string; label: string; icon: LucideIcon }[] }) {
    return (
        <Panel title="Acciones Rápidas" description={description}>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 xl:grid-cols-2">
                {actions.map(({ href, label, icon: Icon }, index) => (
                    <Button key={href} asChild variant={index === 0 ? 'default' : 'secondary'} className="h-auto min-h-10 justify-start whitespace-normal px-2.5 py-2 text-left text-sm leading-tight">
                        <Link href={href}><Icon />{label}</Link>
                    </Button>
                ))}
            </div>
        </Panel>
    );
}

const columnsLayout = "grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_24rem]";

function AdminDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [alerts, setAlerts] = useState<{ id: string; name: string; stock: number }[]>([]);
    const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);

    useEffect(() => {
        apiClient.get<AdminStats>('/api/v1/stats').then(setStats).catch(() => setStats(null));
        apiClient.get<{ id: string; name: string; stock: number }[]>('/api/v1/stock-alerts').then(setAlerts).catch(() => setAlerts([]));
        const today = dayKey(new Date());
        apiClient.get<Appointment[]>('/api/v1/appointments')
            .then((rows) => setTodayAppointments(rows
                .filter((row) => dayKey(new Date(row.datetime)) === today && row.status !== 'cancelled')
                .sort((left, right) => +new Date(left.datetime) - +new Date(right.datetime))))
            .catch(() => setTodayAppointments([]));
    }, []);

    const cards = [
        { title: "Citas de Hoy", value: stats?.appointmentsToday ?? '—', icon: Calendar },
        { title: "Ingresos Semanales", value: stats ? money(stats.weeklyRevenue) : '—', icon: DollarSign },
        { title: "Productos con Bajo Stock", value: stats?.lowStock ?? '—', icon: Warehouse },
    ];

    return (
        <div className="space-y-4">
            <PageHeading title="Panel de Administrador" subtitle={`¡Bienvenido de nuevo, ${user?.displayName}!`} />
            <StatCards cards={cards} />
            <div className={columnsLayout}>
                <div className="contents lg:block lg:min-w-0">
                    <Panel title="Citas de hoy" description="Agenda del día, sin las citas canceladas.">
                        {todayAppointments.length === 0 && <p className="text-sm text-muted-foreground">Hoy no hay citas.</p>}
                        <ul className="max-h-72 divide-y overflow-y-auto sm:max-h-96">
                            {todayAppointments.map((appointment) => (
                                <li key={appointment.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 py-2 text-sm first:pt-0 last:pb-0 sm:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1.2fr)]">
                                    <span className="whitespace-nowrap font-medium tabular-nums">{format(new Date(appointment.datetime), "h:mm a", { locale: es })}</span>
                                    <div className="min-w-0 break-words">
                                        <p className="font-medium">{appointment.client?.displayName ?? 'Cliente'}</p>
                                        <p className="text-muted-foreground">{appointment.services?.map((service) => service.name).join(', ') || 'Cita'}</p>
                                    </div>
                                    <span className="col-start-2 break-words text-muted-foreground sm:col-start-auto">{appointment.barber?.name}</span>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </div>
                <div className="contents lg:block lg:min-w-0 lg:space-y-4">
                    <div className="order-first min-w-0">
                    <QuickActions
                        description="Gestiona tu salón de forma eficiente."
                        actions={[
                            { href: "/dashboard/appointments", label: "Ver Todas las Citas", icon: Calendar },
                            { href: "/dashboard/clients", label: "Ver Clientes", icon: Users },
                            { href: "/dashboard/cash", label: "Abrir Caja", icon: DollarSign },
                            { href: "/dashboard/inventory", label: "Gestionar Inventario", icon: Warehouse },
                            { href: "/dashboard/hours", label: "Actualizar Horarios", icon: CalendarClock },
                            { href: "/dashboard/settings", label: "Configuración", icon: Settings },
                        ]}
                    />
                    </div>
                    <Panel title="Alertas de stock" description="Productos que bajaron del umbral configurado.">
                        {alerts.length === 0 && <p className="text-sm text-muted-foreground">No hay alertas de stock pendientes.</p>}
                        <ul className="-m-1 max-h-72 divide-y overflow-y-auto p-1">
                            {alerts.map((alert) => (
                                <li key={alert.id} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                                    <span className="min-w-0 break-words">{alert.name} quedó en {alert.stock} unidades.</span>
                                    <Button size="sm" variant="outline" className="shrink-0" onClick={() => apiClient.post(`/api/v1/stock-alerts/${alert.id}`).then(() => setAlerts((current) => current.filter((item) => item.id !== alert.id)))}>Visto</Button>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </div>
            </div>
            <WaitlistPanel showBarber />
        </div>
    );
}

function SuperAdminDashboard() {
     const { user } = useAuth();
    return (
        <div className="space-y-4">
            <PageHeading title="Panel de Super Administrador" subtitle={`Bienvenido, ${user?.displayName}. Tienes el control total del sistema.`} />
             <Card className="max-w-xl">
                <CardHeader className="p-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <ShieldCheck className="h-5 w-5 shrink-0 text-destructive" />
                        <span>Gestión del Sistema</span>
                    </CardTitle>
                    <CardDescription>Añade o elimina administradores del sistema.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <Button asChild className="h-10 text-sm">
                       <Link href="/dashboard/admins">
                            <Users />
                            Gestionar Administradores
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}

type MonthPreview = { serviceTotal: number; completedServices: number; services: { name: string; count: number; total: number }[] };

function BarberDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState<BarberStats | null>(null);
    const [month, setMonth] = useState<MonthPreview | null>(null);

    useEffect(() => {
        apiClient.get<BarberStats>('/api/v1/stats').then(setStats).catch(() => setStats(null));
        const today = new Date();
        const from = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
        const to = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        apiClient.get<MonthPreview>(`/api/v1/cash-cut?from=${from}&to=${to}`).then(setMonth).catch(() => setMonth(null));
    }, []);

    const cards = [
        { title: "Citas para Hoy", value: stats?.appointmentsToday ?? '—', icon: Calendar },
        { title: "Citas de la Semana", value: stats?.appointmentsWeek ?? '—', icon: Calendar },
        { title: "Ganancias de la Semana", value: stats ? money(stats.weeklyRevenue) : '—', icon: DollarSign },
    ];

    return (
        <div className="space-y-4">
            <PageHeading title={`¡Bienvenido, ${user?.displayName.split(' ')[0]}!`} subtitle="Aquí tienes un resumen de tu actividad." />
            <StatCards cards={cards} />
            <div className={columnsLayout}>
                <div className="min-w-0 lg:order-2">
                    <QuickActions
                        description="Gestiona tu agenda y disponibilidad."
                        actions={[
                            { href: "/dashboard/appointments", label: "Ver Mis Citas", icon: Calendar },
                            { href: "/dashboard/schedule", label: "Gestionar Mi Horario", icon: CalendarClock },
                        ]}
                    />
                </div>
                <Panel title="Resumen del mes" description="Plata y cantidad de cada servicio ya completado.">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-wrap gap-x-8 gap-y-2">
                            <div>
                                <p className="text-sm text-muted-foreground">Plata</p>
                                <p className="text-2xl font-bold tabular-nums">{month ? money(month.serviceTotal) : '—'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Recortes</p>
                                <p className="text-2xl font-bold tabular-nums">{month?.completedServices ?? '—'}</p>
                            </div>
                        </div>
                        <Button asChild variant="outline" className="h-10 text-sm"><Link href="/dashboard/month">Ver recortes del mes</Link></Button>
                    </div>
                    <ul className="mt-3 max-h-72 divide-y overflow-y-auto border-t empty:hidden">
                        {(month?.services ?? []).map((service) => (
                            <li key={service.name} className="flex items-center justify-between gap-3 py-2 text-sm last:pb-0">
                                <span className="min-w-0 break-words">{service.name}</span>
                                <span className="shrink-0 tabular-nums text-muted-foreground">{service.count} · {money(service.total)}</span>
                            </li>
                        ))}
                        {month && month.services.length === 0 && <li className="pt-3 text-sm text-muted-foreground">Este mes todavía no tienes recortes completados.</li>}
                    </ul>
                </Panel>
            </div>
            <WaitlistPanel showBarber={false} />
        </div>
    );
}

function ClientDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState<ClientStats | null>(null);

    useEffect(() => {
        apiClient.get<ClientStats>('/api/v1/stats').then(setStats).catch(() => setStats(null));
    }, []);

    const nextAppointment = stats?.nextAppointment;
    const nextDate = nextAppointment ? format(new Date(nextAppointment.datetime), "EEEE d 'de' MMMM 'a las' h:mm a", { locale: es }) : null;
     return (
        <div className="space-y-4">
            <PageHeading title={`¡Bienvenido de nuevo, ${user?.displayName.split(' ')[0]}!`} />

            <div className="grid gap-4 md:grid-cols-2">
                <Card className="flex flex-col bg-primary text-primary-foreground">
                    <CardHeader className="p-4">
                        <CardTitle className="text-lg">Reserva tu Próxima Visita</CardTitle>
                        <CardDescription className="text-primary-foreground/80">¿Un nuevo look? Por aquí.</CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto p-4 pt-0">
                        <Button asChild variant="secondary" className="h-10 w-full bg-primary-foreground text-sm text-primary hover:bg-primary-foreground/90 md:w-auto">
                           <Link href="/dashboard/book">
                                <Scissors />
                                Reservar Ahora
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="flex flex-col">
                    <CardHeader className="p-4">
                        <CardTitle className="text-lg">Tu Próxima Cita</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-2 p-4 pt-0 text-sm">
                        {nextAppointment ? (
                            <>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 shrink-0 text-muted-foreground"/>
                                    <p className="font-semibold first-letter:uppercase">{nextDate}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Scissors className="h-4 w-4 shrink-0 text-muted-foreground"/>
                                    <p>con {nextAppointment.barberName}</p>
                                </div>
                            </>
                        ) : (
                            <p className="text-muted-foreground">No tienes citas programadas.</p>
                        )}
                        <div className="mt-auto pt-2">
                            <Button asChild variant="outline" className="h-10 w-full text-sm md:w-auto">
                                <Link href="/dashboard/appointments">Gestionar Cita</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Panel title="Tu Historial" description="Revisa tus visitas pasadas y servicios favoritos.">
                   <ul className="grid grid-cols-1 xl:grid-cols-2 xl:gap-x-8">
                       {(stats?.history ?? []).map((visit) => (
                           <li key={visit.datetime} className="flex items-center justify-between gap-3 border-t py-2.5">
                               <div className="flex min-w-0 items-center gap-3">
                                <Clock className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block"/>
                                <div className="min-w-0 break-words">
                                   <p className="text-sm font-medium">{visit.serviceNames.join(' y ')}</p>
                                   <p className="text-sm text-muted-foreground">{format(new Date(visit.datetime), "d 'de' MMMM, yyyy", { locale: es })} con {visit.barberName}</p>
                                </div>
                               </div>
                               <Button asChild variant="outline" size="sm" className="shrink-0">
                                    <Link href="/dashboard/book">Re-reservar</Link>
                               </Button>
                           </li>
                       ))}
                       {stats && stats.history.length === 0 && (
                           <li className="text-sm text-muted-foreground xl:col-span-2">Todavía no tienes visitas completadas.</li>
                       )}
                   </ul>
                   <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                       <Button variant="link" className="h-auto p-0 text-sm" asChild><Link href="/dashboard/appointments">Ver todo el historial</Link></Button>
                       <Button variant="link" className="h-auto p-0 text-sm" asChild><Link href="/dashboard/opinions">Dejar una opinión</Link></Button>
                   </div>
            </Panel>
        </div>
    );
}

export default function DashboardPage() {
  const { role } = useAuth();
  
  if (role === 'superadmin') {
    return <SuperAdminDashboard />;
  }

  if (role === 'admin') {
    return <AdminDashboard />;
  }
  
  if (role === 'barber') {
      return <BarberDashboard />;
  }

  return <ClientDashboard />;
}
