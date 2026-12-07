import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { who, canSee, addMessage, markRead, label } from '../../../../lib/dm.js';
export const dynamic = 'force-dynamic';
async function load(req, params) {
  const u = await who(req); if (!u) return { err: fail('Please sign in.', 401) };
  const id = parseInt((await params).id, 10);
  const t = id ? (await q('SELECT * FROM dm_threads WHERE id = $1', [id]))[0] : null;
  if (!(await canSee(u, t))) return { err: fail('Conversation not found.', 404) };
  return { u, t };
}
// GET: the messages (marks the conversation read).  POST {body}: reply.
export const GET = handler(async (req, ctx) => {
  const { u, t, err } = await load(req, ctx.params); if (err) return err;
  const since = parseInt(new URL(req.url).searchParams.get('after') || '0', 10) || 0;
  const rows = await q(`SELECT m.id, m.body, m.created_at, m.sender_member, m.sender_admin, a.name AS admin_name, mb.name AS m_name, mb.company AS m_company
      FROM dm_messages m LEFT JOIN admins a ON a.id = m.sender_admin LEFT JOIN members mb ON mb.id = m.sender_member
      WHERE m.thread_id = $1 AND m.id > $2 ORDER BY m.created_at, m.id LIMIT 500`, [t.id, since]);
  await markRead(u, t.id);
  const otherId = u.as === 'admin' ? t.member_a : (t.kind === 'staff' ? null : (t.member_a === u.member.id ? t.member_b : t.member_a));
  const o = otherId ? (await q('SELECT id, name, company, email, phone, city, state, status FROM members WHERE id = $1', [otherId]))[0] : null;
  return json({
    thread: { id: t.id, kind: t.kind, with: u.as !== 'admin' && t.kind === 'staff' ? 'TWA Office' : label(o), place: o ? [o.city, o.state].filter(Boolean).join(', ') : '',
      member: u.as === 'admin' && o ? { id: o.id, email: o.email, phone: o.phone, status: o.status } : undefined },
    messages: rows.map((m) => ({
      id: m.id, body: m.body, at: m.created_at,
      mine: u.as === 'admin' ? !!m.sender_admin : m.sender_member === u.member.id,
      from: m.sender_admin ? (u.as === 'admin' ? (m.admin_name || 'TWA staff') : 'TWA Office' + (m.admin_name ? ' · ' + m.admin_name.split(' ')[0] : '')) : (m.m_name || m.m_company || 'Member'),
    })),
  });
});
export const POST = handler(async (req, ctx) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const { u, t, err } = await load(req, ctx.params); if (err) return err;
  const b = await readJson(req);
  try { await addMessage(u, t.id, b.body); } catch (e) { return fail(e.message, e.status || 400); }
  return json({ ok: true });
});
