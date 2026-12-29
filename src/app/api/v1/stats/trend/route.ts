import { json } from '@/server/shared/http/api-handler';
import { withActor } from '@/server/shared/http/with-actor';
import { statsController } from '@/server/modules/stats';

export const GET = withActor(async (actor, request) => {
  const url = new URL(request.url);
  return json(await statsController.trend(actor, url.searchParams.get('days')));
});
