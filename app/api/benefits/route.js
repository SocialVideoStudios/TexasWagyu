import { loadPartners } from '../../../lib/partners.js';
import { handler } from '../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Public: paid-up Industry Partners with their approved offerings (promo codes hidden).
export const GET = handler(async () => {
  const partners = await loadPartners('paid_until > now()', [], { publicView: true });
  return Response.json({ partners }, { headers: { 'cache-control': 'public, max-age=60' } });
});
