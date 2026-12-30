import { expect, test, type Page, type Route } from '@playwright/test';

const client = {
  id: 'client-1',
  displayName: 'Ana Gómez',
  documentNumber: '00000000',
  role: 'client',
  phone: '3001234567',
  preferences: [] as string[],
  avatarUrl: null,
};

const barberUser = {
  id: 'barber-user',
  displayName: 'Luis Pérez',
  documentNumber: '22222222',
  role: 'barber',
  phone: '3000000000',
  preferences: [] as string[],
  avatarUrl: null,
};

const adminUser = {
  id: 'admin-1',
  displayName: 'Marta Ruiz',
  documentNumber: '11111111',
  role: 'admin',
  phone: '3000000001',
  preferences: [] as string[],
  avatarUrl: null,
};

const barber = {
  id: 'b1',
  userId: 'barber-user',
  name: 'Luis Pérez',
  documentNumber: '',
  phone: '',
  skills: ['Corte'],
  schedule: {},
  rating: 5,
  imageUrl: 'https://placehold.co/100x100.png',
};

const service = {
  id: 's1',
  name: 'Corte clásico',
  durationMinutes: 30,
  price: 25000,
  description: 'Corte y peinado',
  isSpecial: false,
};

const turn = { id: 't1', start: '09:00', end: '09:30', isExtra: false };

function rejectDialogs(page: Page) {
  page.on('dialog', (dialog) => {
    throw new Error(`Apareció una alerta del navegador: ${dialog.message()}`);
  });
}

async function fulfill(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

async function mockSession(page: Page, user: typeof client) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    if (path.endsWith('/auth/me')) return fulfill(route, user);
    if (path.endsWith('/messages/unread')) return fulfill(route, []);
    if (path === '/api/v1/stats') return fulfill(route, { role: user.role, nextAppointment: null, history: [], appointmentsToday: 0, appointmentsWeek: 0, weeklyRevenue: 0 });
    if (path === '/api/v1/appointments' && method === 'GET') return fulfill(route, []);
    if (path === '/api/v1/appointments' && method === 'POST') return fulfill(route, { id: 'apt-new' }, 201);
    if (path === '/api/v1/barbers') return fulfill(route, [barber]);
    if (path === '/api/v1/barbers/b1/services') return fulfill(route, [service]);
    if (path.startsWith('/api/v1/barbers/b1/turns')) return fulfill(route, { turns: [turn], closed: false, depositAmount: 0 });
    if (path === '/api/v1/barbers/me/services' && method === 'GET') return fulfill(route, [service]);
    if (path === '/api/v1/lunch-policy') return fulfill(route, { durationMinutes: 60 });
    if (path === '/api/v1/barbers/me/open-days') return fulfill(route, { weekLoaded: false });
    return fulfill(route, []);
  });
}

test.beforeEach(({ page }) => {
  rejectDialogs(page);
});

test('la portada muestra el salón y lleva a reservar o entrar', async ({ page }) => {
  await page.route('**/api/v1/public/barbers', (route) => fulfill(route, [barber]));
  await page.route('**/api/v1/public/barbers/b1/services', (route) => fulfill(route, [service]));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('heading', { level: 1, name: 'SGB Barberías' })).toBeVisible();
  await expect(page.getByText('SalonFlow')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Iniciar sesión' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reservar cita' }).first()).toBeVisible();
  await expect(page.getByText('Todos los derechos reservados')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cómo funciona' })).toBeVisible();
  await expect(page.getByText('Luis Pérez')).toBeVisible();
});

test('el inicio de sesión está en español, con el nombre del salón y errores junto al campo', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('heading', { level: 1, name: 'SGB Barberías' })).toBeVisible();
  await expect(page.getByText('SalonFlow')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Google/ })).toHaveCount(0);
  await expect(page.getByText('Todos los derechos reservados')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reservar sin cuenta' })).toBeVisible();

  const documentField = page.getByLabel('Número de Documento');
  const passwordField = page.getByLabel('Contraseña');
  await expect(passwordField).toHaveValue('');
  const labelSize = await page.getByText('Número de Documento', { exact: true }).evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(labelSize).toBeGreaterThanOrEqual(16);
  const fieldHeight = await documentField.evaluate((node) => node.getBoundingClientRect().height);
  expect(fieldHeight).toBeGreaterThanOrEqual(44);
  const buttonHeight = await page.getByRole('button', { name: 'Ingresar' }).evaluate((node) => node.getBoundingClientRect().height);
  expect(buttonHeight).toBeGreaterThanOrEqual(44);

  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('Escribe el documento y la contraseña.');

  await passwordField.fill('clave-secreta');
  await page.getByRole('button', { name: 'Mostrar' }).click();
  await expect(passwordField).toHaveAttribute('type', 'text');
  await expect(passwordField).toHaveValue('clave-secreta');

  await page.route('**/api/v1/auth/login', (route) => fulfill(route, { error: { code: 'UNAUTHENTICATED', message: 'Documento o contraseña incorrectos.' } }, 401));
  await documentField.fill('00000000');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('Documento o contraseña incorrectos.');
  await expect(page).toHaveURL(/\/login$/);
});

test('registrarse pide los datos en español y avisa en la misma pantalla', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('tab', { name: 'Registrarse' }).click();
  await expect(page.getByPlaceholder('Ej: Ana Gómez')).toBeVisible();
  await page.getByRole('button', { name: 'Crear Cuenta' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('Completa todos los campos.');
});

test('recuperar la contraseña muestra documento y celular', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '¿Olvidaste tu contraseña?' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible();
  await expect(page.getByLabel('Número de documento')).toBeVisible();
  await expect(page.getByLabel('Celular registrado')).toBeVisible();
  await page.getByRole('button', { name: 'Volver al inicio de sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SGB Barberías' })).toBeVisible();
});

test('reservar sin cuenta aparta la cita con el abono', async ({ page }) => {
  await page.route('**/api/v1/public/barbers', (route) => fulfill(route, [barber]));
  await page.route('**/api/v1/public/barbers/b1/services', (route) => fulfill(route, [service]));
  await page.route('**/api/v1/public/barbers/b1/turns**', (route) => fulfill(route, { turns: [turn], closed: false, depositAmount: 15000 }));
  await page.route('**/api/v1/public/appointments', (route) => fulfill(route, { id: 'apt-public', depositAmount: 15000, depositStatus: 'pending' }, 201));

  await page.goto('/reservar');
  await expect(page.getByRole('heading', { name: 'Reservar sin cuenta' })).toBeVisible();
  await expect(page.getByText('Todos los derechos reservados')).toBeVisible();
  await page.getByRole('button', { name: /Luis Pérez/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: /Corte clásico/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: '09:00 a 09:30' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText('Esta reserva pide un abono de')).toBeVisible();
  await page.getByLabel('Nombre').fill('Ana Gómez');
  await page.getByLabel('Número de documento').fill('99999999');
  await page.getByLabel('Celular').fill('3001234567');
  await page.getByRole('button', { name: 'Apartar con abono' }).click();
  await expect(page.getByRole('heading', { name: 'Cita apartada' })).toBeVisible();
  await expect(page.getByText(/Recuperar contraseña/)).toBeVisible();
});

test('sin abono configurado no deja apartar la cita pública', async ({ page }) => {
  await page.route('**/api/v1/public/barbers', (route) => fulfill(route, [barber]));
  await page.route('**/api/v1/public/barbers/b1/services', (route) => fulfill(route, [service]));
  await page.route('**/api/v1/public/barbers/b1/turns**', (route) => fulfill(route, { turns: [turn], closed: false, depositAmount: 0 }));

  await page.goto('/reservar');
  await page.getByRole('button', { name: /Luis Pérez/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: /Corte clásico/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: '09:00 a 09:30' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText('El salón no tiene un abono configurado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apartar con abono' })).toBeDisabled();
});

test('el cliente reserva desde el panel y ve el aviso de confirmación', async ({ page }) => {
  await mockSession(page, client);
  await page.goto('/dashboard/book');
  await expect(page.getByRole('heading', { name: 'Reservar una cita' })).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Reservar Cita' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: /Luis Pérez/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: /Corte clásico/ }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: '09:00', exact: true }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText('Luis Pérez')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByText('Cita reservada', { exact: true })).toBeVisible();
});

test('cancelar una cita muestra el error en el cuadro, no en una alerta', async ({ page }) => {
  const when = new Date();
  when.setDate(when.getDate() + 1);
  when.setHours(10, 0, 0, 0);
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    if (path.endsWith('/auth/me')) return fulfill(route, client);
    if (path.endsWith('/messages/unread')) return fulfill(route, []);
    if (path === '/api/v1/appointments' && method === 'GET') {
      return fulfill(route, [{
        id: 'apt-1',
        userId: client.id,
        barberId: barber.id,
        serviceIds: [service.id],
        datetime: when.toISOString(),
        status: 'scheduled',
        attendance: 'pending',
        depositStatus: 'paid',
        depositAmount: 0,
        barber: { id: barber.id, name: barber.name },
        services: [{ id: service.id, name: service.name, duration: 30, price: 25000, description: service.description }],
      }]);
    }
    if (path.endsWith('/cancel')) {
      return fulfill(route, { error: { code: 'INVALID_STATE', message: 'Ya pasó el tiempo para cancelar.' } }, 409);
    }
    return fulfill(route, []);
  });

  await page.goto('/dashboard/appointments');
  await page.getByRole('button', { name: 'Mañana' }).click();
  await expect(page.getByText('Corte clásico')).toBeVisible();
  await page.getByRole('button', { name: 'Alternar menú' }).click();
  await page.getByRole('menuitem', { name: 'Cancelar' }).click();
  await expect(page.getByRole('heading', { name: 'Cancelar Cita' })).toBeVisible();
  await page.getByLabel('Motivo de la cancelación (obligatorio)').fill('Tengo un cruce de horario');
  await page.getByRole('button', { name: 'Sí, Cancelar Cita' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('Ya pasó el tiempo para cancelar.');
  await expect(page.getByRole('heading', { name: 'Cancelar Cita' })).toBeVisible();
});

test('el barbero ve el horario y el administrador no puede guardar un barbero a medias', async ({ page }) => {
  await mockSession(page, barberUser);
  await page.goto('/dashboard/schedule');
  await expect(page.getByRole('heading', { name: 'Mi horario' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Marcar un día libre' })).toBeVisible();

  await page.unroute('**/api/v1/**');
  await mockSession(page, adminUser);
  await page.goto('/dashboard/barbers');
  await expect(page.getByRole('heading', { name: 'Gestionar Barberos' })).toBeVisible();
  await page.getByRole('button', { name: 'Añadir Barbero' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Añadir Barbero' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('Completa todos los campos obligatorios.');
});

test('el administrador edita la semana de cada barbero en una sola lista', async ({ page }) => {
  const week = { monday: { start: '09:00 AM', end: '06:00 PM' }, tuesday: null, wednesday: null, thursday: null, friday: null, saturday: null, sunday: null };
  let saved: unknown = null;
  await mockSession(page, adminUser);
  await page.route('**/api/v1/salon-hours', (route) => fulfill(route, {
    lunchMinutes: 60,
    barbers: [
      { id: 'b1', name: 'Luis Pérez', imageUrl: '', schedule: week, plans: [{ dayOfWeek: 1, open: '09:00 AM', close: '06:00 PM', lunchStart: '12:00 PM', lunchEnd: '01:00 PM' }] },
      { id: 'b2', name: 'Sara Díaz', imageUrl: '', schedule: week, plans: [] },
    ],
  }));
  await page.route('**/api/v1/barbers/b1/schedule', (route) => {
    saved = route.request().postDataJSON();
    return fulfill(route, saved);
  });

  await page.goto('/dashboard/hours');
  await expect(page.getByRole('heading', { level: 1, name: 'Horario' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Lunes' })).toHaveCount(1);
  await expect(page.getByText('12:00 PM a 01:00 PM')).toBeVisible();
  await expect(page.getByText(/Turnos:/)).toHaveCount(0);

  const opening = page.getByLabel('Apertura del Lunes');
  const fits = await opening.evaluate((node: HTMLInputElement) => {
    const probe = node.cloneNode() as HTMLInputElement;
    probe.style.cssText = 'position:absolute;width:auto;min-width:0';
    document.body.appendChild(probe);
    const natural = probe.getBoundingClientRect().width;
    probe.remove();
    return node.getBoundingClientRect().width >= natural && parseFloat(getComputedStyle(node).paddingRight) >= 12;
  });
  expect(fits).toBe(true);

  await opening.fill('10:00');
  await expect(page.getByText('Turnos: 09:00 AM a 06:00 PM')).toBeVisible();
  await page.getByRole('switch', { name: 'Abre el Martes' }).click();

  await page.getByRole('tab', { name: /Sara Díaz/ }).click();
  await expect(page.getByLabel('Apertura del Lunes')).toHaveValue('09:00');
  await page.getByLabel('Buscar barbero').fill('zzz');
  await expect(page.getByText('Ningún barbero coincide con la búsqueda.')).toBeVisible();
  await page.getByLabel('Buscar barbero').fill('luis');
  await expect(page.getByLabel('Apertura del Lunes')).toHaveValue('10:00');

  await page.getByRole('button', { name: 'Guardar horario' }).click();
  await expect(page.getByText('Horario guardado', { exact: true })).toBeVisible();
  expect(saved).toEqual({ ...week, monday: { start: '10:00 AM', end: '06:00 PM' }, tuesday: { start: '08:00 AM', end: '05:00 PM' } });
});

test('la bitácora pagina en una lista compacta y vuelve a la primera página al filtrar', async ({ page }) => {
  await mockSession(page, { ...adminUser, role: 'superadmin' });
  const entries = Array.from({ length: 25 }, (_, index) => ({
    id: `e${index + 1}`,
    at: '2026-12-01T15:00:00.000Z',
    actor: 'Marta Ruiz',
    action: index % 2 ? 'Editar' : 'Crear',
    resource: `Recurso ${index + 1}`,
  }));
  await page.route('**/api/v1/audit', (route) => fulfill(route, entries));
  await page.goto('/dashboard/audit');

  const table = page.getByRole('table', { name: 'Bitácora' });
  await expect(table.getByRole('cell', { name: 'Recurso 1', exact: true })).toBeVisible();
  await expect(page.getByText('1–12 de 25')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText('13–24 de 25')).toBeVisible();

  await page.getByRole('button', { name: 'Crear' }).click();
  await expect(page.getByText('1–12 de 13')).toBeVisible();
  await page.getByLabel('Buscar en la bitácora').fill('zzz');
  await expect(page.getByText('Nada coincide con ese filtro.')).toBeVisible();
});

test('los campos de fecha tienen bordes suaves, ancho suficiente y el icono a la derecha', async ({ page }) => {
  await mockSession(page, adminUser);
  await page.goto('/dashboard/appointments');
  const field = page.getByLabel('Elegir día');
  await expect(field).toBeVisible();
  const style = await field.evaluate((node) => {
    const computed = getComputedStyle(node);
    return { display: computed.display, radius: parseFloat(computed.borderTopLeftRadius), padding: parseFloat(computed.paddingRight), width: node.getBoundingClientRect().width };
  });
  expect(style.display).toBe('block');
  expect(style.radius).toBeLessThan(20);
  expect(style.padding).toBeGreaterThanOrEqual(12);
  expect(style.width).toBeGreaterThanOrEqual(176);
});

const agendaAppointment = (id: string, status: string) => ({
  id,
  userId: client.id,
  barberId: barber.id,
  serviceIds: [service.id],
  datetime: new Date().toISOString(),
  status,
  attendance: 'pending',
  depositStatus: 'paid',
  depositAmount: 0,
  client: { id: client.id, displayName: client.displayName },
  barber: { id: barber.id, name: barber.name },
  services: [{ id: service.id, name: service.name, duration: 30, price: 25000, description: service.description }],
});

test('la agenda filtra citas, abre el comprobante desde el detalle y separa la lista de espera', async ({ page }) => {
  await mockSession(page, adminUser);
  await page.route('**/api/v1/appointments', (route) => fulfill(route, [agendaAppointment('a1', 'scheduled'), agendaAppointment('a2', 'completed')]));
  await page.route('**/api/v1/waitlist', (route) => fulfill(route, [{ id: 'w1', date: '2026-12-31', status: 'waiting', createdAt: '', clientName: 'Sara Díaz', clientPhone: null, barberName: barber.name, serviceName: service.name }]));
  await page.route('**/api/v1/appointments/a1/receipt', (route) => fulfill(route, { kind: 'appointment', client: client.displayName, when: new Date().toISOString(), services: [{ name: service.name, price: 25000 }], status: 'scheduled', depositStatus: 'paid' }));
  await page.goto('/dashboard/appointments');

  const table = page.getByRole('table', { name: 'Todas las Citas' });
  await expect(table.getByText('Completada')).toBeVisible();
  await expect(page.getByText('Sara Díaz')).toBeHidden();
  await page.getByRole('combobox', { name: 'Estado' }).click();
  await page.getByRole('option', { name: 'Solo pendientes' }).click();
  await expect(table.getByText('Completada')).toHaveCount(0);

  await page.getByRole('button', { name: 'Reservar lo mismo' }).click();
  await expect(page.getByLabel('Día del nuevo turno')).toBeVisible();
  await expect(page.getByRole('button', { name: '09:00' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Alternar menú' }).click();
  await page.getByRole('menuitem', { name: 'Ver Detalles' }).click();
  await page.getByRole('button', { name: 'Ver comprobante' }).click();
  await expect(page.getByRole('button', { name: 'Imprimir' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('tab', { name: 'Lista de espera (1)' }).click();
  await expect(page.getByRole('cell', { name: 'Sara Díaz' })).toBeVisible();
});

test('la ficha del cliente muestra historial y crédito con estados en español', async ({ page }) => {
  await mockSession(page, adminUser);
  await page.route('**/api/v1/clients?*', (route) => fulfill(route, [{ ...client, blocked: false }]));
  await page.route('**/api/v1/clients/client-1/card', (route) => fulfill(route, { ...client, blocked: false, blockReason: null, noShowCount: 1, visits: [] }));
  await page.route('**/api/v1/appointments', (route) => fulfill(route, [agendaAppointment('a1', 'scheduled')]));
  await page.route('**/api/v1/credits', (route) => fulfill(route, { requests: [{ id: 'c1', clientId: client.id, barberName: barber.name, kind: 'owed', status: 'pending_admin', measure: null, limitCuts: null, limitAmount: null, usedCuts: 0, usedAmount: 0 }] }));
  await page.goto('/dashboard/clients');

  await page.getByRole('button', { name: /Ana Gómez/ }).click();
  await expect(page.getByRole('table', { name: 'Historial de citas' }).getByText('Programada')).toBeVisible();
  await page.getByRole('tab', { name: 'Crédito y saldo (1)' }).click();
  await expect(page.getByText('Esperando al administrador')).toBeVisible();
});

test('los recordatorios resumen la cita y permiten ver el mensaje completo', async ({ page }) => {
  await mockSession(page, adminUser);
  const message = 'Hola Ana Gómez, ¿confirmas tu cita del 2026-12-31 a las 10:00 a. m. con Luis Pérez? Responde en SGB: Sí voy o No voy.';
  await page.route('**/api/v1/reminders?*', (route) => fulfill(route, [{ id: 'r1', client: 'Ana Gómez', phone: '3001234567', service: 'Corte clásico', message, whatsapp: 'https://wa.me/3001234567' }]));
  await page.goto('/dashboard/reminders');

  await expect(page.getByLabel('Día de las citas')).toBeVisible();
  await expect(page.getByRole('cell', { name: '10:00 a. m.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute('href', 'https://wa.me/3001234567');
  await page.getByRole('button', { name: 'Ver mensajes completos' }).click();
  await expect(page.getByText(message)).toBeVisible();
});

test('el asistente de reserva muestra el calendario en español y mantiene las acciones a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const turns = Array.from({ length: 30 }, (_, index) => ({ id: `t${index}`, start: `${String(8 + Math.floor(index / 4)).padStart(2, '0')}:${String((index % 4) * 15).padStart(2, '0')}`, end: '20:00', isExtra: false }));
  await page.route('**/api/v1/public/barbers', (route) => fulfill(route, [barber]));
  await page.route('**/api/v1/public/barbers/b1/services', (route) => fulfill(route, [service]));
  await page.route('**/api/v1/public/barbers/b1/turns**', (route) => fulfill(route, { turns, closed: false, depositAmount: 15000 }));
  await page.goto('/reservar');

  const next = page.getByRole('button', { name: 'Siguiente' });
  await expect(page.getByRole('list', { name: 'Pasos' }).getByText('Turno')).toBeVisible();
  await page.getByRole('button', { name: /Luis Pérez/ }).click();
  await next.click();
  await page.getByRole('button', { name: /Corte clásico/ }).click();
  await next.click();
  await expect(page.getByRole('button', { name: 'Avanzar un mes' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(next).toBeInViewport();
  await page.getByRole('button', { name: '08:00 a 20:00' }).click();
  await next.click();
  await expect(page.getByText('Luis Pérez')).toBeVisible();
  await expect(page.getByText('08:00 a 20:00')).toBeVisible();
});

test('el barbero agrega un servicio desde un modal y elige el turno extra antes de la lista', async ({ page }) => {
  await mockSession(page, barberUser);
  const created = { ...service, id: 's2', name: 'Barba' };
  let services = [service];
  await page.route('**/api/v1/barbers/me/services', (route) => {
    if (route.request().method() === 'POST') {
      services = [service, created];
      return fulfill(route, created, 201);
    }
    return fulfill(route, services);
  });
  await page.route('**/api/v1/barbers/me/schedule/preview', (route) => {
    const chosen = Boolean(route.request().postDataJSON().extraServiceId);
    return fulfill(route, {
      needsCounts: false, needsSpecialTime: false, suggestions: [], remainderMinutes: 15, groups: [], effectiveClose: '05:00 PM',
      extra: chosen ? { extensionMinutes: 15, departure: '05:15 PM', start: '04:45 PM', end: '05:15 PM' } : null,
      turns: [{ start: '08:00 AM', end: '08:30 AM', serviceId: 's2', isExtra: false }],
    });
  });
  await page.goto('/dashboard/schedule');

  await expect(page.getByLabel('Apertura')).toHaveText('08:00 AM');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Nuevo servicio' }).click();
  await page.getByLabel('Nombre').fill('Barba');
  await page.getByRole('button', { name: 'Agregar servicio' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('1 de 2 seleccionados')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente' }).click();

  const extra = page.getByLabel(/Qué servicio va en el turno extra/);
  const extraBox = await extra.boundingBox();
  const turnBox = await page.getByText('08:00 AM – 08:30 AM').boundingBox();
  expect(extraBox!.y).toBeLessThan(turnBox!.y);
  await expect(page.getByRole('button', { name: 'Guardar agenda' })).toBeDisabled();
  await extra.click();
  await page.getByRole('option', { name: /Barba/ }).click();
  await expect(page.getByRole('button', { name: 'Guardar agenda' })).toBeEnabled();
});

test('los turnos del día se pueden quitar y el mes muestra los totales primero', async ({ page }) => {
  await mockSession(page, barberUser);
  await page.route('**/api/v1/barbers/me/open-days', (route) => fulfill(route, {
    weekLoaded: true, services: [service],
    days: [{ date: '2026-12-31', label: 'jueves', closed: false, open: '08:00 AM', close: '05:00 PM', lunchStart: '12:00 PM', lunchEnd: '01:00 PM', occupied: [], turns: [{ id: 't1', start: '09:00 AM', end: '09:30 AM', name: service.name, isExtra: false }] }],
  }));
  await page.goto('/dashboard/turns');
  await expect(page.getByRole('button', { name: /1 libre$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Quitar turno de 09:00 AM' }).click();
  await expect(page.getByRole('heading', { name: 'Quitar este turno' })).toBeVisible();

  await page.route('**/api/v1/cash-cut?*', (route) => fulfill(route, { completedServices: 1, serviceTotal: 25000, commission: 10000, commissionPercent: 40, services: [{ name: service.name, count: 1, total: 25000 }], cuts: [{ id: 'c1', when: '2026-12-10T15:00:00Z', client: 'Ana Gómez', service: service.name, price: 25000 }] }));
  await page.goto('/dashboard/month');
  await expect(page.getByRole('table', { name: 'Cada recorte' }).getByText('Ana Gómez')).toBeVisible();
  await expect(page.getByRole('main').getByRole('heading').nth(1)).toHaveText('Plata del mes');
});

test('el crédito separa los pedidos por estado y aprueba el cupo desde el detalle', async ({ page }) => {
  await mockSession(page, adminUser);
  const base = { barberId: 'b1', barberName: barber.name, kind: 'owed', note: null, measure: null, limitCuts: null, limitAmount: null, usedCuts: 0, usedAmount: 0, chargeable: [] };
  const requests: Record<string, unknown>[] = [
    { ...base, id: 'c1', clientName: 'Ana Gómez', status: 'pending_admin' },
    { ...base, id: 'c2', clientName: 'Sara Díaz', status: 'pending_admin' },
  ];
  let decision: unknown = null;
  await page.route('**/api/v1/credits', (route) => fulfill(route, { barbers: [], requests }));
  await page.route('**/api/v1/credits/c2/decide', (route) => {
    decision = route.request().postDataJSON();
    requests[1] = { ...requests[1], status: 'active', measure: 'budget', limitAmount: 50000, chargeable: [{ id: 'a1', service: service.name, when: '2026-12-10T15:00:00Z', price: 25000 }] };
    return fulfill(route, {});
  });
  await page.goto('/dashboard/credits');

  await expect(page.getByRole('tab', { name: 'Pendientes (2)' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: /Sara Díaz/ }).click();
  await page.getByRole('button', { name: 'Presupuesto' }).click();
  await page.getByLabel('Presupuesto en pesos').fill('50000');
  await page.getByRole('button', { name: 'Aprobar cupo' }).click();
  await expect(page.getByRole('tab', { name: 'Pendientes (1)' })).toBeVisible();
  expect(decision).toEqual({ answer: 'approved', kind: 'owed', measure: 'budget', limit: 50000 });
  await page.getByRole('tab', { name: 'Activos (1)' }).click();
  await expect(page.getByRole('button', { name: 'Cargar' })).toBeEnabled();
  await page.getByRole('tab', { name: 'Cerrados (0)' }).click();
  await expect(page.getByText('No hay pedidos en este estado.')).toBeVisible();
});

test('pedidos e inventario se filtran en tablas compactas', async ({ page }) => {
  await mockSession(page, adminUser);
  const order = { id: 'o1', userId: client.id, items: [], total: 18000, status: 'pending', paymentStatus: 'pending', createdAt: '2026-12-10T15:00:00Z', user: { id: client.id, displayName: client.displayName } };
  await page.route('**/api/v1/orders', (route) => fulfill(route, [order]));
  await page.route('**/api/v1/orders/o1/status', (route) => fulfill(route, { ...order, status: 'shipped' }));
  await page.goto('/dashboard/orders');
  await page.getByRole('combobox', { name: 'Estado del pedido de Ana Gómez' }).click();
  await page.getByRole('option', { name: 'Enviado' }).click();
  await expect(page.getByRole('combobox', { name: 'Estado del pedido de Ana Gómez' })).toHaveText('Enviado');
  await page.getByRole('button', { name: 'Pendientes' }).click();
  await expect(page.getByText('Ningún pedido coincide con ese filtro.')).toBeVisible();

  const product = { imageUrl: 'https://placehold.co/100x100.png', price: 20000 };
  await page.route('**/api/v1/inventory', (route) => fulfill(route, [{ ...product, id: 'p1', name: 'Cera', sku: 'C-1', stock: 50 }, { ...product, id: 'p2', name: 'Gel', sku: 'G-1', stock: 0 }]));
  await page.goto('/dashboard/inventory');
  await expect(page.getByRole('cell', { name: '50 en stock' })).toBeVisible();
  await page.getByRole('button', { name: 'Agotados' }).click();
  await expect(page.getByRole('cell', { name: '0 en stock', exact: true })).toBeVisible();
  await expect(page.getByText('C-1')).toHaveCount(0);
});

test('la caja muestra los totales del rango y recalcula el corte', async ({ page }) => {
  await mockSession(page, adminUser);
  const ranges: string[] = [];
  await page.route('**/api/v1/cash-cut?*', (route) => {
    ranges.push(new URL(route.request().url()).searchParams.get('from') ?? '');
    return fulfill(route, { serviceTotal: 100000, commission: 40000, productTotal: 20000, completedServices: 4, services: [{ name: 'Corte de Pelo Clásico, Arreglo de Barba y Perfilado', count: 4, total: 100000 }] });
  });
  await page.route('**/api/v1/stats/trend?*', (route) => fulfill(route, { days: 7, points: [{ date: '2026-12-10', income: 100000, appointments: 4 }] }));
  await page.goto('/dashboard/cash');
  await expect(page.getByText('Servicios completados', { exact: true })).toBeVisible();
  const label = page.getByTitle('Corte de Pelo Clásico, Arreglo de Barba y Perfilado');
  await expect(label).toBeVisible();
  const inside = await label.evaluate((node) => node.getBoundingClientRect().left >= node.closest('svg')!.getBoundingClientRect().left);
  expect(inside).toBe(true);
  await page.getByLabel('Desde').fill('2026-11-01');
  await page.getByRole('button', { name: 'Calcular corte' }).click();
  await expect.poll(() => ranges).toContain('2026-11-01');
});

test('las opiniones se paginan en cuadrícula y se filtran por calificación', async ({ page }) => {
  await mockSession(page, adminUser);
  const items = Array.from({ length: 14 }, (_, index) => ({ id: `f${index}`, appointmentId: `a${index}`, rating: index === 13 ? 2 : 5, comment: `Comentario ${index + 1}.`, user: { displayName: `Cliente ${index + 1}` } }));
  await page.route('**/api/v1/feedback', (route) => fulfill(route, items));
  await page.goto('/dashboard/feedback');
  await expect(page.getByRole('list', { name: 'Opiniones de clientes' }).getByRole('listitem')).toHaveCount(12);
  await expect(page.getByText('1–12 de 14')).toBeVisible();
  await page.getByRole('button', { name: '2 estrellas' }).click();
  await expect(page.getByText('Comentario 14.')).toBeVisible();
  await page.getByRole('button', { name: '1 estrella' }).click();
  await expect(page.getByText('Ninguna opinión coincide con ese filtro.')).toBeVisible();
});

test('el chat mantiene el campo de escritura a la vista y en móvil vuelve a los contactos', async ({ page }) => {
  await mockSession(page, client);
  const messages = Array.from({ length: 40 }, (_, index) => ({ id: `m${index}`, body: `Mensaje número ${index + 1}`, mine: index % 2 === 0, read: true, createdAt: '2026-12-10T15:00:00Z' }));
  await page.route('**/api/v1/messages', (route) => {
    if (route.request().method() === 'POST') {
      const saved = { id: 'nuevo', body: route.request().postDataJSON().body, mine: true, read: false, createdAt: '2026-12-10T16:00:00Z' };
      messages.push(saved);
      return fulfill(route, saved, 201);
    }
    return fulfill(route, [{ id: 'barber-user', displayName: 'Luis Pérez', role: 'barber', incoming: 0, pending: false }]);
  });
  await page.route('**/api/v1/messages?*', (route) => fulfill(route, { messages }));
  await page.goto('/dashboard/messages');
  await page.getByRole('button', { name: /Luis Pérez/ }).click();
  await expect(page.getByText('Mensaje número 40')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeInViewport();
  await page.getByLabel('Escribe un mensaje').fill('Voy en camino');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText('Voy en camino')).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel('Buscar por nombre')).toBeHidden();
  await page.getByRole('button', { name: 'Volver a los contactos' }).click();
  await expect(page.getByLabel('Buscar por nombre')).toBeVisible();
});

test('el inicio del administrador descarta alertas y la bitácora traduce las acciones', async ({ page }) => {
  await mockSession(page, adminUser);
  await page.route('**/api/v1/stock-alerts', (route) => fulfill(route, [{ id: 's1', name: 'Cera', stock: 3 }]));
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Abrir Caja' })).toBeVisible();
  await expect(page.getByText('Cera quedó en 3 unidades.')).toBeVisible();
  await page.getByRole('button', { name: 'Visto' }).click();
  await expect(page.getByText('No hay alertas de stock pendientes.')).toBeVisible();

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockSession(page, { ...adminUser, role: 'superadmin' });
  await page.route('**/api/v1/audit', (route) => fulfill(route, [{ id: 'e1', at: '2026-12-01T15:00:00.000Z', actor: 'Marta Ruiz', action: 'appointment.cancel', resource: 'a1' }]));
  await page.goto('/dashboard/audit');
  await page.getByLabel('Buscar en la bitácora').fill('cancelada');
  await expect(page.getByRole('cell', { name: 'Cita cancelada' })).toBeVisible();
  await page.route('**/api/v1/admins', (route) => fulfill(route, [adminUser]));
  await page.goto('/dashboard/admins');
  await expect(page.getByRole('cell', { name: '11111111' })).toBeVisible();
  await page.getByLabel('Buscar administrador').fill('zzz');
  await expect(page.getByText('Ningún administrador coincide con esa búsqueda.')).toBeVisible();
});

test('la portada limita los servicios y permite verlos todos', async ({ page }) => {
  await page.route('**/api/v1/public/barbers', (route) => fulfill(route, [barber]));
  await page.route('**/api/v1/public/barbers/b1/services', (route) => fulfill(route, Array.from({ length: 8 }, (_, index) => ({ ...service, id: `s${index}`, name: `Servicio ${index + 1}` }))));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Reservar este servicio' })).toHaveCount(6);
  await page.getByRole('button', { name: 'Ver los 8 servicios' }).click();
  await expect(page.getByRole('link', { name: 'Reservar este servicio' })).toHaveCount(8);
});

test('el carrito cambia cantidades con botones accesibles y crea el pedido', async ({ page }) => {
  await mockSession(page, client);
  let order: unknown;
  await page.route('**/api/v1/inventory', (route) => fulfill(route, [{ id: 'p1', name: 'Cera', sku: 'C-1', price: 20000, imageUrl: 'https://placehold.co/100x100.png', availability: 'disponible' }]));
  await page.route('**/api/v1/orders', (route) => {
    order = route.request().postDataJSON();
    return fulfill(route, { id: 'o1' }, 201);
  });
  await page.goto('/dashboard/products');
  await page.getByRole('button', { name: 'Añadir al Carrito' }).click();
  await page.getByRole('button', { name: /Ver carrito de compras/ }).click();
  await page.getByRole('button', { name: 'Sumar una unidad de Cera' }).click();
  await expect(page.getByLabel('Cantidad de Cera')).toHaveValue('2');
  await page.getByRole('button', { name: 'Proceder al Pago' }).click();
  await expect.poll(() => order).toEqual({ items: [{ itemId: 'p1', quantity: 2 }] });
});

test('configuración gestiona festivos y el perfil separa la contraseña', async ({ page }) => {
  await mockSession(page, adminUser);
  let holidays = [{ date: '2027-01-01', reason: 'Año nuevo' }];
  await page.route('**/api/v1/salon-settings', (route) => fulfill(route, { durationMinutes: 60, depositAmount: 10000, commissionPercent: 40, lowStockThreshold: 5 }));
  await page.route('**/api/v1/holidays', (route) => {
    if (route.request().method() === 'POST') holidays = [...holidays, route.request().postDataJSON()];
    return fulfill(route, holidays);
  });
  await page.route('**/api/v1/holidays/2027-01-01', (route) => {
    holidays = holidays.filter((item) => item.date !== '2027-01-01');
    return fulfill(route, { ok: true });
  });
  await page.goto('/dashboard/settings');
  await page.getByLabel('Fecha del festivo').fill('2027-12-25');
  await page.getByLabel('Motivo del festivo').fill('Navidad');
  await page.getByRole('button', { name: 'Guardar festivo' }).click();
  await expect(page.getByText('25 de diciembre de 2027')).toBeVisible();
  await page.getByRole('button', { name: 'Quitar festivo del 1 de enero de 2027' }).click();
  await expect(page.getByText('Año nuevo')).toHaveCount(0);

  await page.goto('/dashboard/profile');
  await expect(page.getByRole('heading', { name: 'Contraseña' })).toBeVisible();
  await expect(page.getByLabel('Nombre Completo')).toHaveValue('Marta Ruiz');
  await expect(page.getByText('Recomendado para Ti')).toHaveCount(0);
});

test('inventario usa el umbral de stock bajo configurado', async ({ page }) => {
  await mockSession(page, adminUser);
  const product = { imageUrl: 'https://placehold.co/100x100.png', price: 20000 };
  await page.route('**/api/v1/inventory', (route) => fulfill(route, [
    { ...product, id: 'p1', name: 'Cera', sku: 'C-1', stock: 30 },
    { ...product, id: 'p2', name: 'Gel', sku: 'G-1', stock: 31 },
    { ...product, id: 'p3', name: 'Talco', sku: 'T-1', stock: 0 },
  ]));
  await page.route('**/api/v1/salon-settings', (route) => fulfill(route, { lowStockThreshold: 30 }));
  await page.goto('/dashboard/inventory');
  await expect(page.getByText('30 en stock')).toHaveClass(/text-destructive/);
  await expect(page.getByText('0 en stock', { exact: true })).toHaveClass(/text-destructive/);
  await expect(page.getByText('31 en stock')).not.toHaveClass(/text-destructive/);
  await page.getByRole('button', { name: 'Stock bajo' }).click();
  await expect(page.getByText('C-1')).toBeVisible();
  await expect(page.getByText('G-1')).toHaveCount(0);
  await expect(page.getByText('T-1')).toHaveCount(0);

  await page.route('**/api/v1/salon-settings', (route) => fulfill(route, { message: 'Error' }, 500));
  await page.reload();
  await expect(page.getByText('No se pudo cargar el umbral de stock bajo').first()).toBeVisible();
  await expect(page.getByText('30 en stock')).not.toHaveClass(/text-destructive/);
});
