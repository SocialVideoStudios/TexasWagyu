import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { promoOut, twaOwn, newId, cleanDraft, MAX_FUNNEL, MAX_SCROLL, TWA } from '../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Staff: every pop-up banner (waiting for approval first). ?own=1 → TWA's own banners, for the staff builder.
export const GET = handler(async (req) => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  if (new URL(req.url).searchParams.get('own') === '1') return json(await twaOwn());
  const rows = await q(`SELECT * FROM partner_promos ORDER BY (status = 'pending') DESC, (partner_id IS NULL) DESC, sort_order, updated_at DESC`);
  const pids = [...new Set(rows.map((r) => r.partner_id).filter(Boolean))];
  const partners = pids.length ? await q('SELECT * FROM partners WHERE id = ANY($1)', [pids]) : [];
  const oids = [...new Set(rows.flatMap((r) => [(r.draft || {}).offerId, (r.live || {}).offerId]).filter(Boolean))];
  const offers = oids.length || pids.length ? await q('SELECT id, partner_id, title, price, price_period, status, expires FROM offerings WHERE id = ANY($1) OR partner_id = ANY($2)', [oids, pids]) : [];
  return json({ maxFunnel: MAX_FUNNEL, maxScroll: MAX_SCROLL, promos: rows.map((r) => {
    const p = r.partner_id ? partners.find((x) => x.id === r.partner_id) || {} : null;
    return Object.assign(promoOut(r, p, offers), { twa: !r.partner_id, company: p ? p.company || '' : TWA.company, partnerActive: !p || !!(p.paid_until && new Date(p.paid_until) > new Date()) }); }) });
});
// Staff: start a new TWA pop-up banner.
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = newId();
  const draft = cleanDraft({ action: 'join', kicker: 'Texas Wagyu Association', headline: 'Join the Texas Wagyu Association', highlight: 'Texas Wagyu',
    lead: 'Connect with Wagyu breeders, producers and industry partners across Texas and beyond.', dealTitle: 'TWA membership', dealSub: 'Member pricing, events and partner offers', dealPill: 'Join today',
    cta: 'Become a member', decline: 'Not now', footnote: 'Texas Wagyu Association', color: '#af102c', bannerMode: 'build', bannerTitle: 'Texas Wagyu Association', bannerSub: 'Connect · Promote · Grow' });
  await q('INSERT INTO partner_promos (id, partner_id, draft) VALUES ($1, NULL, $2)', [id, JSON.stringify(draft)]);
  return json(Object.assign({ created: id }, await twaOwn()));
});
