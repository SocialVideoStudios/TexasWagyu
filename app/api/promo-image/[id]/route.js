import { q } from '../../../../lib/db.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// A promotion's banner or photo. Ids are random and images never change, so they can be cached for a long time.
export const GET = handler(async (req, { params }) => {
  const id = String((await params).id || '');
  const r = /^[a-zA-Z0-9_-]{8,40}$/.test(id) ? (await q('SELECT mime, data FROM promo_images WHERE id = $1', [id]))[0] : null;
  if (!r) return new Response('Not found', { status: 404 });
  return new Response(r.data, { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
});
