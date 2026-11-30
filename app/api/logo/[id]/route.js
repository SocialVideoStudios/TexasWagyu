import { q } from '../../../../lib/db.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Serves a partner's uploaded logo as an image.
export const GET = handler(async (req, { params }) => {
  const { id } = await params;
  const p = (await q('SELECT logo FROM partners WHERE id = $1', [id]))[0];
  const m = p && /^data:(image\/[a-z+]+);base64,(.+)$/.exec(p.logo || '');
  if (!m) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=86400, immutable', 'x-content-type-options': 'nosniff' } });
});
