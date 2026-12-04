import { q } from '../../../../lib/db.js';
import { json, currentAdmin, currentMember } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Which dashboards this person can use. Staff and member accounts are matched by email.
export const GET = handler(async () => {
  const a = await currentAdmin(), m = await currentMember();
  const out = { admin: !!a, member: !!m, memberAccount: !!m, adminAccount: !!a };
  if (a && !m) out.memberAccount = !!(await q('SELECT 1 FROM members WHERE lower(email) = lower($1) LIMIT 1', [a.email]))[0];
  if (m && !a && m.email) out.adminAccount = !!(await q('SELECT 1 FROM admins WHERE lower(email) = lower($1) LIMIT 1', [m.email]))[0];
  return json(out);
});
