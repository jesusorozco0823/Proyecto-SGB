"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarCheck, Scissors, Sparkles, UserRound } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatCop } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RatingStars } from "@/components/ui/rating-stars";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { BrandLogo } from "@/components/brand-logo";

type PublicBarber = { id: string; name: string; skills: string[]; rating: number; imageUrl: string };
type Offering = { id: string; name: string; durationMinutes: number; price: number; description: string | null; isSpecial: boolean };

const mockOpinions = [
  { name: "Camila R.", rating: 5, comment: "Salí con el degradado limpio y a tiempo. El trato fue cercano y el local se siente cuidado." },
  { name: "Andrés M.", rating: 5, comment: "Pedí arreglo de barba y me explicaron el corte antes de empezar. Volveré el próximo mes." },
  { name: "Laura P.", rating: 4, comment: "Buen ambiente, café y una cita puntual. El acabado quedó natural, justo lo que buscaba." },
];

const mockProducts = [
  { name: "Pomada mate", detail: "Fijación media para peinar sin brillo." },
  { name: "Aceite de barba", detail: "Suaviza y deja un aroma discreto." },
  { name: "Aftershave", detail: "Calma la piel después del afeitado." },
];

const steps = [
  { title: "Elige barbero y servicio", text: "Mira el equipo, la calificación y el servicio que quieres." },
  { title: "Aparta tu turno", text: "Reserva con o sin cuenta. Si el salón pide abono, queda pendiente de confirmar." },
  { title: "Llega a tu cita", text: "El día acordado te atienden con el tiempo del servicio que elegiste." },
];

const SERVICES_PREVIEW = 6;

export default function LandingPage() {
  const [barbers, setBarbers] = useState<PublicBarber[]>([]);
  const [servicesByBarber, setServicesByBarber] = useState<Record<string, Offering[]>>({});
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [allServices, setAllServices] = useState(false);

  useEffect(() => {
    apiClient.get<PublicBarber[]>("/api/v1/public/barbers")
      .then(async (rows) => {
        setBarbers(rows);
        const entries = await Promise.all(rows.map(async (barber) => {
          try {
            const services = await apiClient.get<Offering[]>(`/api/v1/public/barbers/${barber.id}/services`);
            return [barber.id, services] as const;
          } catch {
            return [barber.id, []] as const;
          }
        }));
        setServicesByBarber(Object.fromEntries(entries));
      })
      .catch((error) => {
        setBarbers([]);
        setLoadError(error instanceof Error ? error.message : "No se pudieron cargar los barberos.");
      })
      .finally(() => setLoaded(true));
  }, []);

  const services = useMemo(() => {
    const seen = new Map<string, Offering & { barberName: string }>();
    for (const barber of barbers) {
      for (const service of servicesByBarber[barber.id] ?? []) {
        if (!seen.has(service.name)) seen.set(service.name, { ...service, barberName: barber.name });
      }
    }
    return [...seen.values()];
  }, [barbers, servicesByBarber]);

  const shownServices = allServices ? services : services.slice(0, SERVICES_PREVIEW);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
          <Link href="/" aria-label="SGB Barberías" className="inline-flex items-center gap-2 rounded-lg font-headline text-lg font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <BrandLogo sizes="96px" className="h-14 lg:h-16" />
            <span className="hidden -translate-y-0.5 min-[380px]:inline">Barberías</span>
          </Link>
          <nav className="order-3 -mx-1 flex w-[calc(100%+0.5rem)] gap-x-4 overflow-x-auto whitespace-nowrap px-1 text-sm text-muted-foreground lg:order-none lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0">
            <a href="#barberos" className="inline-flex min-h-9 items-center focus-visible:outline-none focus-visible:underline focus-visible:text-foreground lg:min-h-11 hover:text-foreground">Barberos</a>
            <a href="#servicios" className="inline-flex min-h-9 items-center focus-visible:outline-none focus-visible:underline focus-visible:text-foreground lg:min-h-11 hover:text-foreground">Servicios</a>
            <a href="#como-funciona" className="inline-flex min-h-9 items-center focus-visible:outline-none focus-visible:underline focus-visible:text-foreground lg:min-h-11 hover:text-foreground">Cómo funciona</a>
            <a href="#opiniones" className="inline-flex min-h-9 items-center focus-visible:outline-none focus-visible:underline focus-visible:text-foreground lg:min-h-11 hover:text-foreground">Opiniones</a>
            <a href="#productos" className="inline-flex min-h-9 items-center focus-visible:outline-none focus-visible:underline focus-visible:text-foreground lg:min-h-11 hover:text-foreground">Productos</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" className="h-10 px-3 text-sm">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button asChild className="hidden h-10 px-3 text-sm sm:inline-flex">
              <Link href="/reservar">Reservar cita</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:py-14">
          <div className="space-y-5">
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Barbería de barrio, cita a tiempo</p>
            <h1 aria-label="SGB Barberías" className="flex flex-wrap items-center gap-x-3 gap-y-2 font-headline text-2xl font-bold leading-tight min-[380px]:text-3xl sm:gap-x-4 sm:text-5xl">
              <BrandLogo sizes="(min-width: 640px) 216px, 140px" className="h-24 sm:h-40" />
              <span className="-translate-y-0.5 sm:-translate-y-1">Barberías</span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">Cortes, barba y el ritmo del salón en un solo lugar. Reserva tu turno y llega sabiendo quién te atiende.</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/reservar">Reservar cita</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/login">Iniciar sesión</Link>
              </Button>
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-md flex-col gap-3">
            <Card className="mr-8 -rotate-2 shadow-lg">
              <CardHeader className="p-4">
                <CardTitle className="flex items-center gap-2 text-base"><Scissors className="h-4 w-4 shrink-0" /> Corte del día</CardTitle>
                <CardDescription>Turnos publicados por cada barbero.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="ml-8 rotate-2 shadow-lg">
              <CardHeader className="p-4">
                <CardTitle className="flex items-center gap-2 text-base"><UserRound className="h-4 w-4 shrink-0" /> Tu barbero</CardTitle>
                <CardDescription>Elige según estilo y calificación.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="mx-4 shadow-lg">
              <CardHeader className="p-4">
                <CardTitle className="flex items-center gap-2 text-base"><CalendarCheck className="h-4 w-4 shrink-0" /> Cita lista</CardTitle>
                <CardDescription>Aparta el horario y confirma el abono si el salón lo pide.</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        <section id="barberos" className="scroll-mt-32 border-t bg-card/40 py-10 lg:scroll-mt-24">
          <div className="mx-auto max-w-6xl space-y-5 px-4">
            <div>
              <h2 className="font-headline text-2xl font-bold sm:text-3xl">Barberos</h2>
              <p className="text-muted-foreground">El equipo publicado ahora mismo en el salón.</p>
            </div>
            {!loaded && <p className="text-muted-foreground">Cargando barberos…</p>}
            {loadError && <p className="text-sm text-destructive">{loadError}</p>}
            {loaded && !loadError && barbers.length === 0 && <p className="text-muted-foreground">Todavía no hay barberos publicados.</p>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {barbers.map((barber) => (
                <Card key={barber.id} className="flex flex-col gap-4 p-4">
                  <div className="flex flex-1 items-start gap-4">
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      <Image src={barber.imageUrl} alt={barber.name} fill sizes="96px" className="object-cover" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <CardTitle className="break-words text-lg leading-tight">{barber.name}</CardTitle>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <RatingStars value={barber.rating} readOnly size="sm" />
                        <span>{barber.rating}</span>
                      </div>
                      <CardDescription>{barber.skills.slice(0, 3).join(" · ") || "Servicios del salón"}</CardDescription>
                    </div>
                  </div>
                  <Button asChild className="h-10 w-full text-sm">
                    <Link href="/reservar">Reservar con {barber.name.split(" ")[0]}</Link>
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="servicios" className="scroll-mt-32 py-10 lg:scroll-mt-24">
          <div className="mx-auto max-w-6xl space-y-5 px-4">
            <div>
              <h2 className="font-headline text-2xl font-bold sm:text-3xl">Servicios</h2>
              <p className="text-muted-foreground">Precios y duración publicados por los barberos.</p>
            </div>
            {loaded && services.length === 0 && <p className="text-muted-foreground">Cuando un barbero publique servicios, aparecerán aquí.</p>}
            <div id="lista-servicios" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shownServices.map((service) => (
                <Card key={service.name} className="flex flex-col gap-3 p-4">
                  <div className="flex-1 space-y-1">
                    <CardTitle className="text-base leading-snug">{service.name}</CardTitle>
                    <CardDescription>{service.description || "Servicio del salón"}</CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">{formatCop(service.price)}</span> · {service.durationMinutes} min
                    </p>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/reservar">Reservar este servicio</Link>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            {services.length > SERVICES_PREVIEW && (
              <div className="flex justify-center">
                <Button type="button" variant="secondary" className="h-10 text-sm" aria-expanded={allServices} aria-controls="lista-servicios" onClick={() => setAllServices((value) => !value)}>
                  {allServices ? "Ver menos servicios" : `Ver los ${services.length} servicios`}
                </Button>
              </div>
            )}
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-32 border-y bg-card/40 py-10 lg:scroll-mt-24">
          <div className="mx-auto max-w-6xl space-y-5 px-4">
            <h2 className="font-headline text-2xl font-bold sm:text-3xl">Cómo funciona</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {steps.map((step, index) => (
                <Card key={step.title} className="flex items-start gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-headline">{index + 1}</span>
                  <div className="space-y-1">
                    <CardTitle className="text-base leading-snug">{step.title}</CardTitle>
                    <CardDescription>{step.text}</CardDescription>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="opiniones" className="scroll-mt-32 py-10 lg:scroll-mt-24">
          <div className="mx-auto max-w-6xl space-y-5 px-4">
            <div>
              <h2 className="font-headline text-2xl font-bold sm:text-3xl">Opiniones</h2>
              <p className="text-muted-foreground">Ejemplos del tono que buscamos en cada visita. Las opiniones reales quedan en el panel.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {mockOpinions.map((opinion) => (
                <Card key={opinion.name} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{opinion.name}</CardTitle>
                    <RatingStars value={opinion.rating} readOnly size="sm" />
                  </div>
                  <p className="text-sm text-muted-foreground">“{opinion.comment}”</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="productos" className="scroll-mt-32 border-t bg-card/40 py-10 lg:scroll-mt-24">
          <div className="mx-auto max-w-6xl space-y-5 px-4">
            <div>
              <h2 className="font-headline text-2xl font-bold sm:text-3xl">Productos</h2>
              <p className="text-muted-foreground">Una vitrina de ejemplo. El catálogo real se compra desde la cuenta de cliente.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {mockProducts.map((product) => (
                <Card key={product.name} className="flex items-start gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Sparkles className="h-4 w-4" /></span>
                  <div className="space-y-1">
                    <CardTitle className="text-base leading-snug">{product.name}</CardTitle>
                    <CardDescription>{product.detail}</CardDescription>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
