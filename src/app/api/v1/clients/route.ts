import { json } from '@/server/shared/http/api-handler';
import { withActor } from '@/server/shared/http/with-actor';
import { salonController } from '@/server/modules/salon';

export const GET = withActor(async (actor, request) => {
  const query = new URL(request.url).searchParams.get('q');
  return json(await salonController.searchClients(actor, query));
});
