import { q } from '../../../../lib/db.js';
import { currentAdmin, checkPassword, hashPassword, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Change your own staff password.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const b = await readJson(req);
  const row = (await q('SELECT password_hash FROM admins WHERE id = $1', [me.id]))[0];
  if (!checkPassword(b.current || '', row.password_hash)) return fail('Your current password is incorrect.', 400);
  if (String(b.password || '').length < 10) return fail('Use a new password of at least 10 characters.');
  await q('UPDATE admins SET password_hash = $1 WHERE id = $2', [hashPassword(b.password), me.id]);
  return json({ ok: true });
});
