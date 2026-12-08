import { randomBytes } from 'crypto';
import type { PasswordHasher } from '@/server/shared/auth/password-hasher';
import { writeAudit } from '@/server/shared/audit/write-audit';
import { invalidate } from '@/server/shared/cache/read-cache';
import { DomainError } from '@/server/shared/errors/domain-error';
import { formatDisplayTime } from '@/server/shared/time/schedule-time';
import type { AccountRepository } from '@/server/modules/auth/application/ports';
import type { AgendaRepository } from '@/server/modules/barbers/application/agenda.ports';
import type { BarberRepository } from '@/server/modules/barbers/application/ports';
import type { AppointmentRepository } from '@/server/modules/appointments/application/ports';

const DEFAULT_AVATAR = 'https://placehold.co/100x100.png';

export class PublicBookingService {
  constructor(
    private readonly barbers: BarberRepository,
    private readonly agenda: AgendaRepository,
    private readonly appointments: AppointmentRepository,
    private readonly accounts: AccountRepository,
    private readonly passwords: PasswordHasher,
  ) {}

  async catalog() {
    const rows = await this.barbers.list();
    return rows.map((barber) => ({
      id: barber.id,
      name: barber.name,
      skills: barber.skills,
      rating: barber.rating,
      imageUrl: barber.imageUrl,
    }));
  }

  async services(barberId: string) {
    const barber = await this.barbers.findById(barberId);
    if (!barber) throw new DomainError('NOT_FOUND', 'No encontramos ese barbero.');
    const rows = await this.agenda.listOfferings(barberId);
    return rows.map((item) => ({
      id: item.id,
      name: item.name,
      durationMinutes: item.durationMinutes,
      price: item.price,
      description: item.description,
      isSpecial: item.isSpecial,
    }));
  }

  async turns(barberId: string, date: string, serviceId: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new DomainError('VALIDATION', 'La fecha no es válida.');
    }
    const barber = await this.barbers.findById(barberId);
    if (!barber) throw new DomainError('NOT_FOUND', 'No encontramos ese barbero.');
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const day = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
    const depositAmount = await this.agenda.depositAmount();
    if (day && await this.agenda.isClosed(barberId, day)) {
      return { turns: [], closed: true, depositAmount };
    }
    const offerings = await this.agenda.listOfferings(barberId);
    const offering = offerings.find((item) => item.id === serviceId);
    if (!offering) throw new DomainError('NOT_FOUND', 'Ese servicio no está disponible.');
    const turns = await this.agenda.openTurns(barberId, date);
    return {
      closed: false,
      depositAmount,
      turns: turns
        .filter((turn) => turn.serviceId === offering.id || (turn.serviceId === null && turn.durationMinutes === offering.durationMinutes))
        .map((turn) => ({
          id: turn.id,
          start: formatDisplayTime(turn.startMin),
          end: formatDisplayTime(turn.endMin),
          isExtra: turn.isExtra,
        })),
    };
  }

  async book(input: {
    displayName: string;
    documentNumber: string;
    phone: string;
    barberId: string;
    barberServiceId: string;
    dayTurnId: string;
  }) {
    const deposit = await this.appointments.depositAmount();
    if (deposit <= 0) {
      throw new DomainError('INVALID_STATE', 'Para reservar sin cuenta hace falta un abono. El salón todavía no lo configuró.');
    }
    const existing = await this.accounts.findByDocument(input.documentNumber);
    if (existing) {
      throw new DomainError('DUPLICATE', 'Ese documento ya tiene cuenta. Entra para reservar.');
    }

    const turn = await this.appointments.findOpenTurn(input.dayTurnId);
    if (!turn || turn.barberId !== input.barberId || turn.status !== 'open') {
      throw new DomainError('APPOINTMENT_OVERLAP', 'Ese turno ya no está disponible.');
    }
    const offering = await this.appointments.findOffering(input.barberServiceId);
    if (!offering || !offering.active || offering.barberId !== input.barberId) {
      throw new DomainError('VALIDATION', 'Ese servicio no está disponible.');
    }
    const matches = turn.serviceId
      ? turn.serviceId === offering.id
      : turn.durationMinutes === offering.durationMinutes;
    if (!matches) {
      throw new DomainError('VALIDATION', 'Ese turno no corresponde al servicio elegido.');
    }
    const startsAt = atLocalMinutes(turn.date, turn.startMin);
    const endsAt = atLocalMinutes(turn.date, turn.endMin);
    if (startsAt.getTime() <= Date.now()) {
      throw new DomainError('INVALID_STATE', 'La cita debe ser en el futuro.');
    }

    const passwordHash = await this.passwords.hash(randomBytes(32).toString('base64url'));
    let account;
    try {
      account = await this.accounts.createClient({
        displayName: input.displayName,
        documentNumber: input.documentNumber,
        phone: input.phone,
        passwordHash,
        avatarUrl: DEFAULT_AVATAR,
      });
    } catch (error) {
      if (error instanceof DomainError && error.code === 'DUPLICATE') {
        throw new DomainError('DUPLICATE', 'Ese documento ya tiene cuenta. Entra para reservar.');
      }
      throw error;
    }

    const booked = await this.appointments.bookTurn({
      userId: account.id,
      barberId: input.barberId,
      dayTurnId: turn.id,
      barberServiceId: offering.id,
      startsAt,
      endsAt,
      depositStatus: 'pending',
      depositAmount: deposit,
    });
    await writeAudit(account.id, 'appointment.book', booked.id);
    const when = new Date(booked.datetime);
    try {
      await this.appointments.tellBarber({
        barberUserId: booked.barber.userId,
        clientId: booked.userId,
        clientName: booked.client.displayName,
        serviceName: booked.services[0]?.name ?? offering.name,
        whenLabel: when.toLocaleString('es-CO', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
      });
    } catch {
      // La cita ya quedó guardada.
    }
    invalidate('appointments:', 'stats:', 'cash:', 'messages:');
    return {
      id: booked.id,
      depositAmount: deposit,
      depositStatus: 'pending' as const,
    };
  }
}

function atLocalMinutes(day: Date, minutes: number) {
  const date = new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}
