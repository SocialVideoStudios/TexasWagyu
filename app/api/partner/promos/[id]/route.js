import { q } from '../../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { mine, cleanDraft, missing, pruneImages } from '../../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
async function own(id, memberId) {
  return (await q(`SELECT pr.* FROM partner_promos pr JOIN partners p ON p.id = pr.partner_id WHERE pr.id = $1 AND p.member_id = $2`, [String(id), memberId]))[0] || null;
}
const same = (a, b) => JSON.stringify(cleanDraft(a)) === JSON.stringify(cleanDraft(b));
// Save the draft. With submit: true it's sent to TWA for approval (the approved version, if any, stays live meanwhile).
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember(); if (!m) return fail('Not signed in', 401);
  const r = await own((await params).id, m.id); if (!r) return fail('Pop-up banner not found.', 404);
  const b = await readJson(req), d = cleanDraft(b.draft);
  d.action = 'offer'; d.link = ''; // partners' buttons always add one of their own offers
  if (d.banner && !(await q('SELECT 1 FROM promo_images WHERE id = $1 AND promo_id = $2', [d.banner, r.id])).length) d.banner = '';
  if (d.photo && !(await q('SELECT 1 FROM promo_images WHERE id = $1 AND promo_id = $2', [d.photo, r.id])).length) d.photo = '';
  const offer = d.offerId ? (await q(`SELECT status, expires FROM offerings WHERE id = $1 AND partner_id = $2`, [d.offerId, r.partner_id]))[0] : null;
  if (d.offerId && !offer) d.offerId = '';
  let status;
  if (r.live && same(d, r.live)) status = 'approved';
  else if (b.submit) {
    const need = missing(d, offer && offer.status === 'approved' && !(offer.expires && offer.expires < new Date().toISOString().slice(0, 10)));
    if (need.length) return fail('Before sending it for approval: ' + need.join('; ') + '.');
    status = 'pending';
  } else status = r.status === 'pending' && same(d, r.draft) ? 'pending' : 'draft';
  await q(`UPDATE partner_promos SET draft = $2, status = $3, submitted_at = CASE WHEN $3 = 'pending' AND status <> 'pending' THEN now() ELSE submitted_at END,
    review_note = CASE WHEN $3 = 'pending' THEN '' ELSE review_note END, updated_at = now() WHERE id = $1`, [r.id, JSON.stringify(d), status]);
  await pruneImages(r.id);
  return json(await mine(m.id));
});
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember(); if (!m) return fail('Not signed in', 401);
  const r = await own((await params).id, m.id); if (!r) return fail('Pop-up banner not found.', 404);
  await q('DELETE FROM partner_promos WHERE id = $1', [r.id]);
  return json(await mine(m.id));
});
