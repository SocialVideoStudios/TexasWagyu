import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { checkPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { blocked, failed, cleared } from '../../../../lib/throttle.js';
export const dynamic = 'force-dynamic';
// Members sign in with the email on their record and the password they created.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const pw = String(b.password || '').slice(0, 200);
  const ip = ((await headers()).get('x-forwarded-for') || '').split(',')[0].trim();
  if (!email || !pw) return fail('Enter your email and password.');
  if (blocked(email, ip)) return fail('Too many tries. Wait 15 minutes, or use your invitation link to reset your password.', 429);
  const rows = await q('SELECT id, password_hash FROM members WHERE lower(email) = $1 AND password_hash IS NOT NULL ORDER BY activated_at DESC NULLS LAST, id', [email]);
  const m = rows.find((r) => checkPassword(pw, r.password_hash));
  if (!m) { failed(email, ip); await new Promise((r) => setTimeout(r, 800)); return fail('Email or password is incorrect.', 401); }
  cleared(email);
  await startSession('member', m.id);
  return json({ ok: true });
});
