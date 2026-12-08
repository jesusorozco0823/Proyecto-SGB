function bogotaDate(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', ...options }).format(new Date());
}

export function SiteFooter() {
  const year = bogotaDate({ year: 'numeric' });
  const today = bogotaDate({ day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
      <p>© {year} SGB Barberías. Todos los derechos reservados.</p>
      <p className="mt-1" suppressHydrationWarning>{today}</p>
    </footer>
  );
}
