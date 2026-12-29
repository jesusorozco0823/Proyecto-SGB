import assert from 'node:assert/strict';
import test from 'node:test';
import type { Actor } from '@/server/shared/auth/actor';
import { DomainError } from '@/server/shared/errors/domain-error';
import { addDays, startOfLocalDay } from '@/server/shared/time/calendar';
import type { StatsRepository, TrendAppointment, TrendOrder } from '@/server/modules/stats/application/ports';
import { StatsService } from '@/server/modules/stats/application/stats.service';
import { StatsController } from '@/server/modules/stats/presentation/stats.controller';

const admin: Actor = { id: 'admin-1', role: 'admin', displayName: 'Admin', documentNumber: '11111111', phone: null, preferences: [], avatarUrl: null };
const barber: Actor = { id: 'barber-user', role: 'barber', displayName: 'Barbero', documentNumber: '22222222', phone: null, preferences: [], avatarUrl: null };
const client: Actor = { id: 'client-1', role: 'client', displayName: 'Cliente', documentNumber: '33333333', phone: null, preferences: [], avatarUrl: null };
const superadmin: Actor = { id: 'super-1', role: 'superadmin', displayName: 'Super', documentNumber: '00000000', phone: null, preferences: [], avatarUrl: null };

function localKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function atHour(day: Date, hour: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
}

function repository(rows: { appointments: TrendAppointment[]; orders: TrendOrder[]; seenBarber?: string[] }) {
  return {
    listTrendAppointments: async (where: { barberUserId?: string }) => {
      rows.seenBarber?.push(where.barberUserId ?? '');
      return rows.appointments;
    },
    listPaidOrders: async () => rows.orders,
  } as unknown as StatsRepository;
}

test('la tendencia de 7 días incluye ceros y el ingreso del administrador suma pedidos pagados', async () => {
  const today = startOfLocalDay(new Date());
  const yesterday = addDays(today, -1);
  const service = new StatsService(repository({
    appointments: [
      { startsAt: atHour(today, 10), status: 'completed', price: 25000 },
      { startsAt: atHour(today, 11), status: 'scheduled', price: 30000 },
      { startsAt: atHour(today, 12), status: 'cancelled', price: 40000 },
      { startsAt: atHour(yesterday, 9), status: 'completed', price: 12000 },
    ],
    orders: [{ createdAt: atHour(today, 15), total: 8000 }],
  }));

  const trend = await service.trend(admin, 7);
  assert.equal(trend.days, 7);
  assert.equal(trend.points.length, 7);
  assert.equal(trend.points[0]?.date, localKey(addDays(today, -6)));
  assert.equal(trend.points[6]?.date, localKey(today));
  assert.deepEqual(trend.points[6], { date: localKey(today), income: 33000, appointments: 2 });
  assert.deepEqual(trend.points[5], { date: localKey(yesterday), income: 12000, appointments: 1 });
  assert.equal(trend.points[0]?.income, 0);
  assert.equal(trend.points[0]?.appointments, 0);
});

test('el barbero solo pide sus citas y no suma productos', async () => {
  const today = startOfLocalDay(new Date());
  const seen: string[] = [];
  const service = new StatsService(repository({
    appointments: [{ startsAt: atHour(today, 10), status: 'completed', price: 25000 }],
    orders: [{ createdAt: atHour(today, 15), total: 8000 }],
    seenBarber: seen,
  }));

  const trend = await service.trend(barber, 30);
  assert.equal(trend.days, 30);
  assert.equal(trend.points.length, 30);
  assert.deepEqual(seen, ['barber-user']);
  assert.deepEqual(trend.points[29], { date: localKey(today), income: 25000, appointments: 1 });
});

async function expectCode(run: () => Promise<unknown>, code: string) {
  try {
    await run();
  } catch (error) {
    assert.equal(error instanceof DomainError && error.code === code, true);
    return;
  }
  assert.fail('La llamada inválida fue aceptada.');
}

test('cliente y superadmin no ven la tendencia', async () => {
  const service = new StatsService(repository({ appointments: [], orders: [] }));
  await expectCode(() => service.trend(client, 7), 'FORBIDDEN');
  await expectCode(() => service.trend(superadmin, 7), 'FORBIDDEN');
});

test('la tendencia rechaza un rango distinto de 7 o 30', async () => {
  const controller = new StatsController(new StatsService(repository({ appointments: [], orders: [] })));
  await expectCode(() => controller.trend(admin, '14'), 'VALIDATION');
  await expectCode(() => controller.trend(admin, null), 'VALIDATION');
  const trend = await controller.trend(admin, '7');
  assert.equal(trend.days, 7);
});
