import { handler } from '../../../lib/handler.js';
import { livePromos } from '../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Public: approved partner promotions. ?funnel=1 → the ones TWA put in the membership sign-up; ?id= → one promotion.
export const GET = handler(async (req) => {
  const u = new URL(req.url).searchParams;
  const promos = await livePromos({ funnelOnly: u.get('funnel') === '1', id: u.get('id') || null });
  return Response.json({ promos }, { headers: { 'cache-control': 'public, max-age=60' } });
});
