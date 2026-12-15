import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { makeLink } from '../../../../lib/pwreset.js';
export const dynamic = 'force-dynamic';
// Password reset requests made while email wasn't connected.
// Members: staff send the member's invitation link. Staff: another staff member creates a one-hour reset link.
export const GET = handler(async () => {
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const rows = await q(`SELECT s.value->>'at' AS at, m.id, m.name, m.company, m.email, m.invite_token
    FROM settings s JOIN members m ON m.id = (s.value->>'member')::int WHERE s.key LIKE 'pwreq:%' ORDER BY s.updated_at DESC LIMIT 200`);
  const staff = await q(`SELECT s.value->>'at' AS at, a.id, a.name, a.email
    FROM settings s JOIN admins a ON a.id = (s.value->>'member')::int WHERE s.key LIKE 'apwreq:%' ORDER BY s.updated_at DESC LIMIT 50`);
  return json({
    requests: rows.map((r) => ({ id: r.id, name: r.name || '', company: r.company || '', email: r.email || '', at: r.at, inviteToken: r.invite_token || '' })),
    staff: staff.map((r) => ({ id: r.id, name: r.name || '', email: r.email, at: r.at, self: r.id === me.id })),
  });
});
// Body: { staffId } — create a one-hour reset link for another staff member (shown once).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const b = await readJson(req), id = parseInt(b.staffId, 10) || 0;
  if (id === me.id) return fail('You\'re signed in, so change your own password under Staff & activity instead.');
  const a = (await q('SELECT id, email FROM admins WHERE id = $1', [id]))[0];
  if (!a) return fail('That staff account no longer exists.', 404);
  return json({ link: await makeLink('admin', a.id), email: a.email });
});
// Body: { id } or { staffId } — mark a request handled.
export const DELETE = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const b = await readJson(req);
  if (b.staffId != null) await q('DELETE FROM settings WHERE key = $1', ['apwreq:' + (parseInt(b.staffId, 10) || 0)]);
  else await q('DELETE FROM settings WHERE key = $1', ['pwreq:' + (parseInt(b.id, 10) || 0)]);
  return json({ ok: true });
});
