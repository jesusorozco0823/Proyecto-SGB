import { prisma } from '@/server/shared/database/prisma';
import { passwordHasher } from '@/server/shared/auth/password-hasher';
import { PrismaAccountRepository } from '@/server/modules/auth/infrastructure/account.repository';
import { PrismaAgendaRepository } from '@/server/modules/barbers/infrastructure/agenda.repository';
import { PrismaBarberRepository } from '@/server/modules/barbers/infrastructure/barber.repository';
import { PrismaAppointmentRepository } from '@/server/modules/appointments/infrastructure/appointment.repository';
import { PublicBookingService } from '@/server/modules/public/public-booking.service';

export const publicBooking = new PublicBookingService(
  new PrismaBarberRepository(prisma),
  new PrismaAgendaRepository(prisma),
  new PrismaAppointmentRepository(prisma),
  new PrismaAccountRepository(prisma),
  passwordHasher,
);
