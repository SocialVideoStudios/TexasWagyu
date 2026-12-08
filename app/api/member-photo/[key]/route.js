import { q } from '../../../../lib/db.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// A member's profile photo (only shown publicly when they chose to show it).
export const GET = handler(async (req, { params }) => {
  const { key } = await params;
  const r = (await q('SELECT photo FROM members WHERE photo_key = $1', [String(key).slice(0, 40)]))[0];
  const m = r && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(r.photo || '');
  if (!m) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=604800, immutable', 'x-content-type-options': 'nosniff' } });
});
