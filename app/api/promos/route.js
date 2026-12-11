import { handler } from '../../../lib/handler.js';
import { livePromos } from '../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Public: approved pop-up banners. ?funnel=1 → in the membership sign-up; ?scroll=1 → pop up as visitors scroll
// (with their pages and trigger point); ?id= → one banner (button / share link).
export const GET = handler(async (req) => {
  const u = new URL(req.url).searchParams;
  const promos = await livePromos({ funnelOnly: u.get('funnel') === '1', scrollOnly: u.get('scroll') === '1', id: u.get('id') || null });
  return Response.json({ promos }, { headers: { 'cache-control': 'public, max-age=60' } });
});
