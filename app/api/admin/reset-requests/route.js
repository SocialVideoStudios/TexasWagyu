import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Password reset requests made while email wasn't connected. Staff send the member's invitation link instead.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT s.value->>'at' AS at, m.id, m.name, m.company, m.email, m.invite_token
    FROM settings s JOIN members m ON m.id = (s.value->>'member')::int WHERE s.key LIKE 'pwreq:%' ORDER BY s.updated_at DESC LIMIT 200`);
  return json({ requests: rows.map((r) => ({ id: r.id, name: r.name || '', company: r.company || '', email: r.email || '', at: r.at, inviteToken: r.invite_token || '' })) });
});
// Body: { id } — mark a request handled.
export const DELETE = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const b = await readJson(req);
  await q('DELETE FROM settings WHERE key = $1', ['pwreq:' + (parseInt(b.id, 10) || 0)]);
  return json({ ok: true });
});
