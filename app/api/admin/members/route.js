import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { adminMember } from '../../../../lib/members.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q('SELECT * FROM members ORDER BY id');
  return json(rows.map(adminMember));
});
