import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Remove a staff account (not your own) and sign them out everywhere.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const id = Number((await params).id);
  if (id === me.id) return fail("You can't remove your own account.");
  const r = await q('DELETE FROM admins WHERE id = $1 RETURNING id', [id]);
  if (!r[0]) return fail('Staff account not found', 404);
  await q("DELETE FROM sessions WHERE kind = 'admin' AND subject_id = $1", [id]);
  return json({ ok: true });
});
