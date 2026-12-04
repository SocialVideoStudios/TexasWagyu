import { q } from '../../../../lib/db.js';
import { json, fail, sameOrigin, currentAdmin, startSession } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// A signed-in staff member switches to their own member account (same email). Going the other way
// (member -> admin) always needs the staff sign-in, so a member login never unlocks admin.
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin();
  if (!a) return fail('Please sign in as staff first.', 401);
  const m = (await q('SELECT id FROM members WHERE lower(email) = lower($1) ORDER BY password_hash IS NULL, activated_at DESC NULLS LAST, id LIMIT 1', [a.email]))[0];
  if (!m) return fail('There\'s no member account with your staff email (' + a.email + ').', 404);
  await startSession('member', m.id);
  return json({ ok: true });
});
