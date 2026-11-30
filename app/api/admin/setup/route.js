import { q } from '../../../../lib/db.js';
import { SETUP_CODE_HASH, sha256, hashPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';

// Is a first staff account still needed?
export const GET = handler(async () => {
  const n = (await q('SELECT count(*)::int AS n FROM admins'))[0].n;
  return json({ needsSetup: n === 0 });
});

// Create the first staff account with the one-time setup code.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim(), pw = String(b.password || '');
  if ((await q('SELECT count(*)::int AS n FROM admins'))[0].n > 0) return fail('Staff setup is already complete. Sign in instead.', 409);
  if (sha256(String(b.code || '').trim().toUpperCase()) !== SETUP_CODE_HASH) { await new Promise((r) => setTimeout(r, 800)); return fail('That setup code is not correct.', 401); }
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address.');
  if (pw.length < 10) return fail('Use a password of at least 10 characters.');
  const row = (await q('INSERT INTO admins (email, name, password_hash) VALUES ($1,$2,$3) RETURNING id', [email, name, hashPassword(pw)]))[0];
  await startSession('admin', row.id);
  return json({ ok: true });
});
