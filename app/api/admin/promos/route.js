import { q } from '../../../../lib/db.js';
import { json, fail, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { promoOut, MAX_FUNNEL, MAX_SCROLL } from '../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Staff: every partner promotion (waiting for approval first).
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT * FROM partner_promos ORDER BY (status = 'pending') DESC, sort_order, updated_at DESC`);
  const partners = rows.length ? await q('SELECT * FROM partners WHERE id = ANY($1)', [[...new Set(rows.map((r) => r.partner_id))]]) : [];
  const offers = partners.length ? await q('SELECT id, partner_id, title, price, price_period, status, expires FROM offerings WHERE partner_id = ANY($1)', [partners.map((p) => p.id)]) : [];
  return json({ maxFunnel: MAX_FUNNEL, maxScroll: MAX_SCROLL, promos: rows.map((r) => { const p = partners.find((x) => x.id === r.partner_id) || {};
    return Object.assign(promoOut(r, p, offers), { company: p.company || '', partnerActive: !!(p.paid_until && new Date(p.paid_until) > new Date()) }); }) });
});
