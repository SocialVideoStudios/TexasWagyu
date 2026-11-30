import { q } from '../../../../../../lib/db.js';
import { currentAdmin, json, fail, sameOrigin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Cancel a pending staff invitation.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  await q('UPDATE staff_invites SET expires_at = now() WHERE id = $1 AND used_at IS NULL', [Number((await params).id)]);
  return json({ ok: true });
});
