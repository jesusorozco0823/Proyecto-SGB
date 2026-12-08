import { apiHandler, json, routeParam } from '@/server/shared/http/api-handler';
import { assertRate, clientIp } from '@/server/shared/http/rate-limit';
import { DomainError } from '@/server/shared/errors/domain-error';
import { publicBooking } from '@/server/modules/public';

export const GET = apiHandler(async (request, context) => {
  assertRate(`public-turns:${clientIp(request)}`, 60, 15 * 60 * 1000);
  const url = new URL(request.url);
  const date = url.searchParams.get('date');
  const serviceId = url.searchParams.get('serviceId');
  if (!date || !serviceId) throw new DomainError('VALIDATION', 'Elige el día y el servicio.');
  return json(await publicBooking.turns(await routeParam(context, 'id'), date, serviceId));
});
