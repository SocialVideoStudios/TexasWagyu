import { q } from '../../../../lib/db.js';
import { hashPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { memberForToken, finishReset } from '../../../../lib/pwreset.js';
export const dynamic = 'force-dynamic';
const EXPIRED = 'This reset link has expired or was already used. Ask for a new one.';
// Check a reset link before showing the form.
export const GET = handler(async (req) => {
  const m = await memberForToken(new URL(req.url).searchParams.get('t'));
  if (!m) { await new Promise((x) => setTimeout(x, 300)); return fail(EXPIRED, 404); }
  return json({ ok: true, email: m.email || '', name: m.company || m.name || '' });
});
// Set the new password, then sign the member in.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const next = String(b.password || '');
  const m = await memberForToken(b.token);
  if (!m) return fail(EXPIRED, 404);
  if (next.length < 8) return fail('Use at least 8 characters for your new password.');
  if (next.length > 200) return fail('That password is too long.');
  await q('UPDATE members SET password_hash=$1, password_set_at=now(), updated_at=now() WHERE id=$2', [hashPassword(next), m.id]);
  await finishReset(m.id);
  await startSession('member', m.id);
  return json({ ok: true });
});
