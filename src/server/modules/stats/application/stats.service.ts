import type { Actor } from '@/server/shared/auth/actor';
import { CacheTtl, cachedRead } from '@/server/shared/cache/read-cache';
import { DomainError } from '@/server/shared/errors/domain-error';
import { addDays, startOfLocalDay, startOfWeekMonday } from '@/server/shared/time/calendar';
import type { StatsRepository } from '@/server/modules/stats/application/ports';
import { assertRole } from '@/server/shared/auth/authorize';

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function money(value: number) {
  return Math.round(value * 100) / 100;
}

export class StatsService {
  constructor(private readonly stats: StatsRepository) {}

  forActor(actor: Actor) {
    const key = actor.role === 'admin' || actor.role === 'superadmin' ? `stats:${actor.role}` : `stats:${actor.role}:${actor.id}`;
    return cachedRead(key, CacheTtl.lists, () => this.load(actor));
  }

  trend(actor: Actor, days: number) {
    assertRole(actor, ['admin', 'barber']);
    if (days !== 7 && days !== 30) {
      throw new DomainError('VALIDATION', 'La tendencia solo admite 7 o 30 días.');
    }
    const today = localDateKey(startOfLocalDay(new Date()));
    const key = actor.role === 'barber'
      ? `stats:trend:barber:${actor.id}:${days}:${today}`
      : `stats:trend:admin:${days}:${today}`;
    return cachedRead(key, CacheTtl.lists, () => this.loadTrend(actor, days));
  }

  private async loadTrend(actor: Actor, days: 7 | 30) {
    const today = startOfLocalDay(new Date());
    const start = addDays(today, 1 - days);
    const end = addDays(today, 1);
    const barberUserId = actor.role === 'barber' ? actor.id : undefined;
    const [appointments, orders] = await Promise.all([
      this.stats.listTrendAppointments({ from: start, to: end, barberUserId }),
      actor.role === 'admin' ? this.stats.listPaidOrders({ from: start, to: end }) : Promise.resolve([]),
    ]);

    const points = Array.from({ length: days }, (_, index) => {
      const day = addDays(start, index);
      return { date: localDateKey(day), income: 0, appointments: 0 };
    });
    const byDate = new Map(points.map((point) => [point.date, point]));

    for (const appointment of appointments) {
      const point = byDate.get(localDateKey(appointment.startsAt));
      if (!point || appointment.status === 'cancelled') continue;
      point.appointments += 1;
      if (appointment.status === 'completed') point.income += appointment.price;
    }
    for (const order of orders) {
      const point = byDate.get(localDateKey(order.createdAt));
      if (point) point.income += order.total;
    }

    return {
      days,
      points: points.map((point) => ({ ...point, income: money(point.income) })),
    };
  }

  private async load(actor: Actor) {
    const today = startOfLocalDay(new Date());
    const tomorrow = addDays(today, 1);
    const weekStart = startOfWeekMonday(today);
    const weekEnd = addDays(weekStart, 7);

    if (actor.role === 'admin') {
      const [appointmentsToday, serviceRevenue, orderRevenue, newClients, lowStock] = await Promise.all([
        this.stats.countAppointments({ from: today, to: tomorrow }),
        this.stats.sumCompletedServices({ from: weekStart, to: weekEnd }),
        this.stats.sumActiveOrders({ from: weekStart, to: weekEnd }),
        this.stats.countNewClients(weekStart),
        this.stats.lowStockThreshold().then((threshold) => this.stats.countLowStock(threshold)),
      ]);
      return {
        role: 'admin' as const,
        appointmentsToday,
        weeklyRevenue: serviceRevenue + orderRevenue,
        newClients,
        lowStock,
      };
    }

    if (actor.role === 'barber') {
      const [appointmentsToday, appointmentsWeek, weeklyRevenue] = await Promise.all([
        this.stats.countAppointments({ from: today, to: tomorrow, barberUserId: actor.id }),
        this.stats.countAppointments({ from: weekStart, to: weekEnd, barberUserId: actor.id }),
        this.stats.sumCompletedServices({ from: weekStart, to: weekEnd, barberUserId: actor.id }),
      ]);
      return { role: 'barber' as const, appointmentsToday, appointmentsWeek, weeklyRevenue };
    }

    if (actor.role === 'client') {
      const [nextAppointment, history] = await Promise.all([
        this.stats.nextAppointment(actor.id, new Date()),
        this.stats.recentCompleted(actor.id, 5),
      ]);
      return { role: 'client' as const, nextAppointment, history };
    }

    if (actor.role === 'superadmin') {
      return { role: 'superadmin' as const, adminCount: await this.stats.countAdmins() };
    }

    throw new DomainError('FORBIDDEN', 'No hay métricas para este rol.');
  }
}
