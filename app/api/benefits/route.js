import { loadPartners } from '../../../lib/partners.js';
import { currentMember } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
export const dynamic = 'force-dynamic';
const ACTIVE = ['Active', 'Check status'];
// Paid-up Industry Partners with their approved offerings. Promo codes and redemption details are hidden from the
// public and shown to signed-in active members (who also get { member: { active: true } } back).
export const GET = handler(async () => {
  const m = await currentMember().catch(() => null);
  const active = !!(m && ACTIVE.includes(m.status));
  const partners = await loadPartners('paid_until > now()', [], { publicView: true, showCodes: active });
  if (m) return Response.json({ partners, member: { active, status: m.status } }, { headers: { 'cache-control': 'private, no-store' } });
  return Response.json({ partners }, { headers: { 'cache-control': 'public, max-age=60' } });
});
