import { q } from '../../../../lib/db.js';
import { currentMember, checkPassword, hashPassword, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// A signed-in member creates or changes their password.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const b = await readJson(req);
  const next = String(b.password || '');
  if (m.password_hash && !checkPassword(String(b.current || ''), m.password_hash)) return fail('Your current password is incorrect.', 400);
  if (next.length < 8) return fail('Use at least 8 characters for your new password.');
  if (next.length > 200) return fail('That password is too long.');
  await q('UPDATE members SET password_hash=$1, password_set_at=now(), updated_at=now() WHERE id=$2', [hashPassword(next), m.id]);
  return json({ ok: true });
});
