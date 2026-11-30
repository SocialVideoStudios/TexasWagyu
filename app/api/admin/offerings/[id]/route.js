import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Approve / hide an offering, add it to the checkout, or reorder it.
export const PATCH = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { id } = await params;
  const b = await readJson(req);
  const sets = [], vals = [];
  if (b.status !== undefined) { if (!['approved', 'hidden', 'pending', 'draft'].includes(b.status)) return fail('Unknown status'); vals.push(b.status); sets.push('status = $' + vals.length); }
  if (b.inCheckout !== undefined) { vals.push(!!b.inCheckout); sets.push('in_checkout = $' + vals.length); }
  if (b.order !== undefined) { vals.push(Math.max(0, Math.min(9999, Number(b.order) || 0))); sets.push('sort_order = $' + vals.length); }
  if (!sets.length) return fail('Nothing to change');
  vals.push(id);
  const r = await q(`UPDATE offerings SET ${sets.join(', ')}, updated_at = now() WHERE id = $${vals.length} RETURNING id`, vals);
  if (!r[0]) return fail('Offering not found', 404);
  return json({ ok: true });
});
