import Link from "next/link";

function bogotaDate(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", ...options }).format(new Date());
}

export function SiteFooter() {
  const year = bogotaDate({ year: "numeric" });
  const today = bogotaDate({ day: "numeric", month: "long", year: "numeric" });

  return (
    <footer className="border-t border-border bg-background px-4 py-10 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="font-headline text-base font-semibold text-foreground">SGB Barberías</p>
          <p>Citas, barberos y el día a día de la barbería.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/reservar" className="inline-flex min-h-11 items-center hover:text-foreground">Reservar cita</Link>
          <Link href="/login" className="inline-flex min-h-11 items-center hover:text-foreground">Iniciar sesión</Link>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-6xl border-t pt-4 text-center sm:text-left">
        <p>© {year} SGB Barberías. Todos los derechos reservados.</p>
        <p className="mt-1" suppressHydrationWarning>{today}</p>
      </div>
    </footer>
  );
}
