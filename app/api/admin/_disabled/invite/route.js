import { q } from '../../../../lib/db.js';
import { sha256, hashPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
const findInvite = async (t) => (await q('SELECT * FROM staff_invites WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()', [sha256(String(t || ''))]))[0];

// Check an invitation link.
export const GET = handler(async (req) => {
  const inv = await findInvite(new URL(req.url).searchParams.get('t'));
  return inv ? json({ email: inv.email, name: inv.name }) : fail('This invitation is not valid or has expired.', 404);
});

// Accept an invitation: set a password and create the staff account.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const inv = await findInvite(b.t);
  if (!inv) return fail('This invitation is not valid or has expired.', 404);
  const pw = String(b.password || ''), name = String(b.name || inv.name || '').trim().slice(0, 120);
  if (pw.length < 10) return fail('Use a password of at least 10 characters.');
  if ((await q('SELECT 1 FROM admins WHERE email = $1', [inv.email]))[0]) return fail('That email already has a staff account. Sign in instead.', 409);
  const a = (await q('INSERT INTO admins (email, name, password_hash) VALUES ($1,$2,$3) RETURNING id', [inv.email, name, hashPassword(pw)]))[0];
  await q('UPDATE staff_invites SET used_at = now() WHERE id = $1', [inv.id]);
  await startSession('admin', a.id);
  return json({ ok: true });
});
