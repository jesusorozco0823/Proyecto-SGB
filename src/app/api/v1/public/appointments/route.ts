import { z } from 'zod';
import { apiHandler, json, readJson } from '@/server/shared/http/api-handler';
import { assertRate, clientIp } from '@/server/shared/http/rate-limit';
import { publicBooking } from '@/server/modules/public';

const bookSchema = z.object({
  displayName: z.string().trim().min(2, 'Escribe tu nombre'),
  documentNumber: z.string().trim().min(5, 'El documento es demasiado corto'),
  phone: z.string().trim().min(7, 'Escribe un teléfono válido').max(20),
  barberId: z.string().min(1, 'Selecciona un barbero'),
  barberServiceId: z.string().min(1, 'Selecciona un servicio'),
  dayTurnId: z.string().min(1, 'Selecciona un turno'),
});

export const POST = apiHandler(async (request) => {
  const ip = clientIp(request);
  assertRate(`public-book:${ip}`, 8, 15 * 60 * 1000);
  const body = await readJson(request);
  const documentNumber = typeof body === 'object' && body && 'documentNumber' in body ? String((body as { documentNumber?: unknown }).documentNumber ?? '') : '';
  assertRate(`public-book-doc:${ip}:${documentNumber}`, 5, 15 * 60 * 1000);
  const booked = await publicBooking.book(bookSchema.parse(body));
  return json(booked, 201);
});
