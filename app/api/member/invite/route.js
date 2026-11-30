import { q } from '../../../../lib/db.js';
import { json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { ownProfile } from '../../../../lib/member-profile.js';
export const dynamic = 'force-dynamic';
// Look up a member by their private invite link.
export const GET = handler(async (req) => {
  const t = new URL(req.url).searchParams.get('t') || '';
  if (t.length < 20) return fail('This link is not valid.', 404);
  const r = (await q('SELECT * FROM members WHERE invite_token = $1', [t]))[0];
  if (!r) { await new Promise((x) => setTimeout(x, 400)); return fail('This link is not valid.', 404); }
  return json(ownProfile(r));
});
