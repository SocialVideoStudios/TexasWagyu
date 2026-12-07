import { q } from '../../../../../lib/db.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// The photo staff uploaded for an event (stored in the database as a data URL).
export const GET = handler(async (req, { params }) => {
  const { key } = await params;
  const r = (await q('SELECT photo FROM events WHERE key = $1', [String(key).slice(0, 60)]))[0];
  const m = r && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(r.photo || '');
  if (!m) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
});
