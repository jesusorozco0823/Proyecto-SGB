import { apiHandler, json, routeParam } from '@/server/shared/http/api-handler';
import { assertRate, clientIp } from '@/server/shared/http/rate-limit';
import { publicBooking } from '@/server/modules/public';

export const GET = apiHandler(async (request, context) => {
  assertRate(`public-services:${clientIp(request)}`, 60, 15 * 60 * 1000);
  return json(await publicBooking.services(await routeParam(context, 'id')));
});
