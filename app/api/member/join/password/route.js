import { q } from '../../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, startSession, hashPassword } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Right after joining: the new member creates their password. The one-time setup code was handed only to the
// browser that just created the account, and works only while the account has no password yet.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const t = String(b.t || '').slice(0, 100), pw = String(b.password || '');
  if (pw.length < 8) return fail('Use at least 8 characters for your password.');
  if (pw.length > 200) return fail('That password is too long.');
  const m = t ? (await q('SELECT id, password_hash FROM members WHERE invite_token = $1', [t]))[0] : null;
  if (!m) return fail('This setup link has expired. Use “Forgot password” on the member sign-in page, or contact TWA.', 404);
  if (m.password_hash) return fail('A password is already set for this account. Please sign in.', 409);
  await q('UPDATE members SET password_hash = $1, password_set_at = now(), invite_token = NULL, updated_at = now() WHERE id = $2', [hashPassword(pw), m.id]);
  await startSession('member', m.id);
  return json({ ok: true });
});
