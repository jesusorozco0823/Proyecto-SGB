import { apiHandler, json, readJson } from '@/server/shared/http/api-handler';
import { assertRate, clientIp } from '@/server/shared/http/rate-limit';
import { authController } from '@/server/modules/auth';

export const POST = apiHandler(async (request) => {
  const ip = clientIp(request);
  assertRate(`recover:ip:${ip}`, 10, 15 * 60 * 1000);
  const body = await readJson(request);
  const documentNumber = typeof body === 'object' && body && 'documentNumber' in body ? String((body as { documentNumber?: unknown }).documentNumber ?? '') : '';
  assertRate(`recover:doc:${ip}:${documentNumber}`, 5, 15 * 60 * 1000);
  return json(await authController.requestPasswordReset(body));
});
