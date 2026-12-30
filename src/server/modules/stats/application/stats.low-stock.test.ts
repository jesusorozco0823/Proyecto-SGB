import assert from 'node:assert/strict';
import test from 'node:test';
import type { PrismaClient } from '@prisma/client';
import type { Actor } from '@/server/shared/auth/actor';
import { invalidate } from '@/server/shared/cache/read-cache';
import { prisma } from '@/server/shared/database/prisma';
import type { BarberRepository } from '@/server/modules/barbers/application/ports';
import { SalonService } from '@/server/modules/salon/application/salon.service';
import { PrismaStatsRepository } from '@/server/modules/stats/infrastructure/stats.repository';
import type { StatsRepository } from '@/server/modules/stats/application/ports';
import { StatsService } from './stats.service';

const admin: Actor = { id: 'admin-1', role: 'admin', displayName: 'Admin', documentNumber: '11111111', phone: null, preferences: [], avatarUrl: null };

function setup(initial: number | null, stocks: number[]) {
  let policy = initial === null ? null : { durationMinutes: 60, depositAmount: 0, commissionPercent: 40, lowStockThreshold: initial };
  const db = {
    lunchPolicy: {
      findUnique: async () => policy,
      upsert: async ({ update }: { update: NonNullable<typeof policy> }) => (policy = update),
    },
    inventoryItem: {
      count: async ({ where }: { where: { active: boolean; stock: { lte: number } } }) => {
        assert.equal(where.active, true);
        return stocks.filter((stock) => stock <= where.stock.lte).length;
      },
    },
  } as unknown as PrismaClient;
  const real = new PrismaStatsRepository(db);
  const repository = {
    countAppointments: async () => 0,
    sumCompletedServices: async () => 0,
    sumActiveOrders: async () => 0,
    countNewClients: async () => 0,
    lowStockThreshold: () => real.lowStockThreshold(),
    countLowStock: (threshold: number) => real.countLowStock(threshold),
  } as unknown as StatsRepository;
  invalidate('stats:');
  const stats = new StatsService(repository);
  return {
    salon: new SalonService(db, {} as BarberRepository),
    count: async () => {
      const result = await stats.forActor(admin);
      assert.ok(result.role === 'admin');
      return result.lowStock;
    },
  };
}

test('el contador de stock bajo usa el umbral configurado e incluye el valor igual y los agotados', async () => {
  assert.equal(await setup(15, [0, 5, 15, 16]).count(), 3);
  assert.equal(await setup(0, [0, 1]).count(), 1);
});

test('sin configuración guardada el contador usa 5', async () => {
  assert.equal(await setup(null, [5, 6]).count(), 1);
});

test('guardar un umbral nuevo actualiza el contador de inmediato', async (t) => {
  const audit = prisma.auditLog as unknown as { create: () => Promise<unknown> };
  const create = audit.create;
  audit.create = async () => ({});
  t.after(() => { audit.create = create; });
  const { salon, count } = setup(5, [5, 15]);
  assert.equal(await count(), 1);
  await salon.updateSettings(admin, { durationMinutes: 60, depositAmount: 0, commissionPercent: 40, lowStockThreshold: 15 });
  assert.equal(await count(), 2);
});
