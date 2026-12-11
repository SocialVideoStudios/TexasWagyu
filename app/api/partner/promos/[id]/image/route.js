import { q } from '../../../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { saveImage } from '../../../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Upload a banner or photo for a promotion (the page shrinks it first). Returns its id to put in the draft.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember(); if (!m) return fail('Not signed in', 401);
  const id = (await params).id;
  const r = (await q(`SELECT pr.id FROM partner_promos pr JOIN partners p ON p.id = pr.partner_id WHERE pr.id = $1 AND p.member_id = $2`, [String(id), m.id]))[0];
  if (!r) return fail('Pop-up banner not found.', 404);
  const n = (await q(`SELECT count(*)::int AS n FROM promo_images WHERE promo_id = $1 AND created_at > now() - interval '1 hour'`, [r.id]))[0].n;
  if (n > 40) return fail('Too many uploads. Try again in a while.', 429);
  const out = await saveImage(r.id, (await readJson(req)).dataUrl);
  if (out.error) return fail(out.error);
  return json(out);
});
