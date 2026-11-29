import { apiHandler, json, readJson } from '@/server/shared/http/api-handler';
import { assertRate, clientIp } from '@/server/shared/http/rate-limit';
import { authController } from '@/server/modules/auth';

export const POST = apiHandler(async (request) => {
  assertRate(`recover-complete:ip:${clientIp(request)}`, 8, 15 * 60 * 1000);
  return json(await authController.completePasswordReset(await readJson(request)));
});
