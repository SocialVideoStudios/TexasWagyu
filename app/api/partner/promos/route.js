import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { mine, newId, cleanDraft, MAX_PER_MEMBER } from '../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// The signed-in member's promotions across all their partner companies.
export const GET = handler(async () => {
  const m = await currentMember(); if (!m) return fail('Not signed in', 401);
  return json(await mine(m.id));
});
// Start a new promotion for one of their companies, pre-filled from the company and its first approved offer.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember(); if (!m) return fail('Not signed in', 401);
  const b = await readJson(req);
  const p = (await q('SELECT * FROM partners WHERE id = $1 AND member_id = $2', [String(b.partnerId || ''), m.id]))[0];
  if (!p) return fail('Choose one of your Industry Partner companies.', 404);
  const n = (await q(`SELECT count(*)::int AS n FROM partner_promos pr JOIN partners p ON p.id = pr.partner_id WHERE p.member_id = $1`, [m.id]))[0].n;
  if (n >= MAX_PER_MEMBER) return fail('You can have up to ' + MAX_PER_MEMBER + ' pop-up banners. Delete one to start another.');
  const o = (await q(`SELECT * FROM offerings WHERE partner_id = $1 ORDER BY (status = 'approved') DESC, sort_order, created_at LIMIT 1`, [p.id]))[0];
  const draft = cleanDraft({
    offerId: o ? o.id : '', kicker: 'TWA Industry Partner', headline: o ? o.title : 'A members-only offer from ' + (p.company || 'us'), highlight: '',
    lead: o ? String(o.description || '').slice(0, 300) : '', dealTitle: o ? o.title : '', dealSub: p.company || '', dealPill: 'Members only',
    cta: 'Add to my membership', decline: 'No thanks, continue to checkout', bullets: [], footnote: p.company ? 'Offered by ' + p.company + ', a TWA Industry Partner.' : '',
    bannerMode: 'build', bannerTitle: p.company || '', bannerSub: o ? o.title : '',
  });
  const id = newId();
  await q('INSERT INTO partner_promos (id, partner_id, draft) VALUES ($1, $2, $3)', [id, p.id, JSON.stringify(draft)]);
  return json(Object.assign({ created: id }, await mine(m.id)));
});
