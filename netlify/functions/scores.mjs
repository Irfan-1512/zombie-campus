// GET: top 10 fastest escapes. POST {name, time}: add one.
import { getStore } from '@netlify/blobs';

export const config = {
  path: '/api/scores',
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

export default async (req) => {
  const store = getStore({ name: 'scores', consistency: 'strong' });

  if (req.method === 'POST') {
    const body = await req.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 16) : '';
    const time = body?.time;
    // the final hold alone takes 90 s
    if (!name || !Number.isInteger(time) || time < 90 || time > 36000) {
      return new Response('Invalid score', { status: 400 });
    }
    // one key per score, so two players saving at once can't overwrite each other
    await store.setJSON(`${String(time).padStart(5, '0')}-${crypto.randomUUID()}`, { name, time });
  } else if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { blobs } = await store.list(); // keys sort by time
  const keys = blobs.map((b) => b.key).sort().slice(0, 10);
  return Response.json(await Promise.all(keys.map((k) => store.get(k, { type: 'json' }))));
};
