import { q } from '../../../../lib/db.js';
import { hashPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { memberForToken, finishReset } from '../../../../lib/pwreset.js';
export const dynamic = 'force-dynamic';
const EXPIRED = 'This reset link has expired or was already used. Ask for a new one.';
// Staff password reset links (public: the link itself is the proof).
export const GET = handler(async (req) => {
  const a = await memberForToken(new URL(req.url).searchParams.get('t'), 'admin');
  if (!a) { await new Promise((x) => setTimeout(x, 300)); return fail(EXPIRED, 404); }
  return json({ ok: true, email: a.email, name: a.name || '' });
});
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const next = String(b.password || '');
  const a = await memberForToken(b.token, 'admin');
  if (!a) return fail(EXPIRED, 404);
  if (next.length < 10) return fail('Use at least 10 characters for your new password.');
  if (next.length > 200) return fail('That password is too long.');
  await q('UPDATE admins SET password_hash=$1 WHERE id=$2', [hashPassword(next), a.id]);
  await finishReset(a.id, 'admin');
  await startSession('admin', a.id);
  return json({ ok: true });
});
