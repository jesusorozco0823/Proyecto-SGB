# **App Name**: SGB Barberías

## Core Features:

- Appointment Scheduling: Clients book a barber, a service offered by that barber, and an open turn.
- User Authentication: Document and password login, with role management for client, barber, admin, and superadmin.
- Barber Profiles: Barber profiles with schedules, offered services, and client ratings.
- Inventory Management: Product listing, stock levels, pricing, and low-stock alerts.
- Sentiment Analysis: Client feedback classified as positive, negative, or neutral.
- Admin Operations: The admin home shows today's appointments, weekly income, and low-stock alerts.
- Client File: Admins search clients, open the file, review appointments and credit, and block or unblock an account.
- Cash Cut: Admins review cash-cut totals and service breakdowns for a date range.
- Salon Settings: Admins edit lunch minutes, deposit, commission, stock threshold, and holidays.

## Style Guidelines:

- Palette: matte barbershop tones. Warm paper background, espresso primary, walnut secondary, and a soft brick destructive.
- Light theme tokens live in `src/app/globals.css`: background `36 22% 95%`, foreground `24 12% 16%`, primary `24 16% 24%`, secondary `32 14% 90%`, accent `30 16% 86%`, destructive `8 32% 40%`.
- Dark theme keeps the same matte family on a deep brown background.
- Font pairing: 'Poppins' (sans-serif) for headlines, and 'PT Sans' (sans-serif) for body text.
- Light and dark themes, with a sun and moon toggle.
- Modern, minimalist icons for services and navigation.
- Clean and spacious layout with a clear hierarchy.

## Panel menu:

- Admin: Panel, Todas las Citas, Clientes, Crédito, Barberos, Horario, Inventario, Pedidos, Caja / Finanzas, Configuración, Opiniones, Mensajes, Recordatorios.
- Barber: Panel, Mis Citas, Crédito, Mi Horario, Turnos disponibles, Recortes del mes, Mensajes, Recordatorios, Mi Perfil.
- Client: Reservar Cita, Mis Citas, Crédito, Opiniones, Mensajes, Productos, Mi Perfil.
- Superadmin: Panel, Gestionar Admins, Citas, Crédito, Bitácora, Mensajes.

## Admin routes:

- `/dashboard` operational home.
- `/dashboard/clients` client search and file.
- `/dashboard/cash` cash cut and service charts.
- `/dashboard/settings` salon settings and holidays.
