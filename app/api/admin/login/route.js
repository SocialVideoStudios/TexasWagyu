import { q } from '../../../../lib/db.js';
import { checkPassword, startSession, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase();
  const a = (await q('SELECT id, password_hash FROM admins WHERE email = $1', [email]))[0];
  if (!a || !checkPassword(b.password || '', a.password_hash)) { await new Promise((r) => setTimeout(r, 800)); return fail('Email or password is incorrect.', 401); }
  await startSession('admin', a.id);
  return json({ ok: true });
});
