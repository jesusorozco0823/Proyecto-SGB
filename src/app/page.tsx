"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarCheck, Scissors, Sparkles, UserRound } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatCop } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { RatingStars } from "@/components/ui/rating-stars";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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

export default function LandingPage() {
  const [barbers, setBarbers] = useState<PublicBarber[]>([]);
  const [servicesByBarber, setServicesByBarber] = useState<Record<string, Offering[]>>({});
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);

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

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="font-headline text-lg font-bold">SGB Barberías</Link>
          <nav className="order-3 flex w-full flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground md:order-none md:w-auto">
            <a href="#barberos" className="inline-flex min-h-11 items-center hover:text-foreground">Barberos</a>
            <a href="#servicios" className="inline-flex min-h-11 items-center hover:text-foreground">Servicios</a>
            <a href="#como-funciona" className="inline-flex min-h-11 items-center hover:text-foreground">Cómo funciona</a>
            <a href="#opiniones" className="inline-flex min-h-11 items-center hover:text-foreground">Opiniones</a>
            <a href="#productos" className="inline-flex min-h-11 items-center hover:text-foreground">Productos</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button asChild>
              <Link href="/reservar">Reservar cita</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
          <div className="space-y-6">
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Barbería de barrio, cita a tiempo</p>
            <h1 className="font-headline text-4xl font-bold leading-tight sm:text-5xl">SGB Barberías</h1>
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
          <div className="mx-auto flex w-full max-w-md flex-col gap-4">
            <Card className="mr-8 -rotate-2 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><Scissors className="h-4 w-4" /> Corte del día</CardTitle>
                <CardDescription>Turnos publicados por cada barbero.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="ml-8 rotate-2 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><UserRound className="h-4 w-4" /> Tu barbero</CardTitle>
                <CardDescription>Elige según estilo y calificación.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><CalendarCheck className="h-4 w-4" /> Cita lista</CardTitle>
                <CardDescription>Aparta el horario y confirma el abono si el salón lo pide.</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        <section id="barberos" className="border-t bg-card/40 px-4 py-14">
          <div className="mx-auto max-w-6xl space-y-6">
            <div>
              <h2 className="font-headline text-3xl font-bold">Barberos</h2>
              <p className="text-muted-foreground">El equipo publicado ahora mismo en el salón.</p>
            </div>
            {!loaded && <p className="text-muted-foreground">Cargando barberos…</p>}
            {loadError && <p className="text-sm text-destructive">{loadError}</p>}
            {loaded && !loadError && barbers.length === 0 && <p className="text-muted-foreground">Todavía no hay barberos publicados.</p>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {barbers.map((barber) => (
                <Card key={barber.id} className="overflow-hidden">
                  <div className="relative h-48 w-full bg-secondary">
                    <Image src={barber.imageUrl} alt={barber.name} fill className="object-cover" />
                  </div>
                  <CardHeader>
                    <CardTitle>{barber.name}</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <RatingStars value={barber.rating} readOnly size="sm" />
                      <span>{barber.rating}</span>
                    </div>
                    <CardDescription>{barber.skills.slice(0, 3).join(" · ") || "Servicios del salón"}</CardDescription>
                  </CardHeader>
                  <CardFooter>
                    <Button asChild className="w-full">
                      <Link href="/reservar">Reservar con {barber.name.split(" ")[0]}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="servicios" className="px-4 py-14">
          <div className="mx-auto max-w-6xl space-y-6">
            <div>
              <h2 className="font-headline text-3xl font-bold">Servicios</h2>
              <p className="text-muted-foreground">Precios y duración publicados por los barberos.</p>
            </div>
            {loaded && services.length === 0 && <p className="text-muted-foreground">Cuando un barbero publique servicios, aparecerán aquí.</p>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <Card key={service.name}>
                  <CardHeader>
                    <CardTitle className="text-xl">{service.name}</CardTitle>
                    <CardDescription>{service.description || "Servicio del salón"}</CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {formatCop(service.price)} · {service.durationMinutes} min
                  </CardContent>
                  <CardFooter>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/reservar">Reservar este servicio</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="border-y bg-card/40 px-4 py-14">
          <div className="mx-auto max-w-6xl space-y-6">
            <h2 className="font-headline text-3xl font-bold">Cómo funciona</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <Card key={step.title}>
                  <CardHeader>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-headline text-lg">{index + 1}</span>
                    <CardTitle className="text-xl">{step.title}</CardTitle>
                    <CardDescription>{step.text}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="opiniones" className="px-4 py-14">
          <div className="mx-auto max-w-6xl space-y-6">
            <div>
              <h2 className="font-headline text-3xl font-bold">Opiniones</h2>
              <p className="text-muted-foreground">Ejemplos del tono que buscamos en cada visita. Las opiniones reales quedan en el panel.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {mockOpinions.map((opinion) => (
                <Card key={opinion.name}>
                  <CardHeader>
                    <CardTitle className="text-lg">{opinion.name}</CardTitle>
                    <RatingStars value={opinion.rating} readOnly size="sm" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">“{opinion.comment}”</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="productos" className="border-t bg-card/40 px-4 py-14">
          <div className="mx-auto max-w-6xl space-y-6">
            <div>
              <h2 className="font-headline text-3xl font-bold">Productos</h2>
              <p className="text-muted-foreground">Una vitrina de ejemplo. El catálogo real se compra desde la cuenta de cliente.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {mockProducts.map((product) => (
                <Card key={product.name}>
                  <CardHeader>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary"><Sparkles className="h-4 w-4" /></span>
                    <CardTitle className="text-xl">{product.name}</CardTitle>
                    <CardDescription>{product.detail}</CardDescription>
                  </CardHeader>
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
