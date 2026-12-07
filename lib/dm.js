import { q } from './db.js';
import { currentAdmin, currentMember } from './auth.js';
// Direct messages. A "staff" thread is one member talking with the TWA office (any staff member can read and reply).
// A "member" thread is two members (member_a < member_b); staff can't read those.
export async function who(req) {
  const as = new URL(req.url).searchParams.get('as') === 'admin' ? 'admin' : 'member';
  if (as === 'admin') { const a = await currentAdmin(); return a ? { as, admin: a, reader: 'a:' + a.id } : null; }
  const m = await currentMember(); return m ? { as, member: m, reader: 'm:' + m.id } : null;
}
const label = (m) => (m ? (m.company && m.name ? m.name + ' · ' + m.company : (m.name || m.company || m.email || 'Member')) : 'Member');
// Threads this person can see, newest first, with unread counts.
export async function listThreads(u) {
  const rows = u.as === 'admin'
    ? await q(`SELECT t.*, NULL::int AS other_id FROM dm_threads t WHERE t.kind = 'staff' ORDER BY t.last_at DESC LIMIT 300`)
    : await q(`SELECT t.* FROM dm_threads t WHERE t.member_a = $1 OR t.member_b = $1 ORDER BY t.last_at DESC LIMIT 300`, [u.member.id]);
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const otherIds = [...new Set(rows.map((r) => (u.as === 'admin' ? r.member_a : (r.kind === 'staff' ? null : (r.member_a === u.member.id ? r.member_b : r.member_a)))).filter(Boolean))];
  const people = otherIds.length ? await q('SELECT id, name, company, email, city, state FROM members WHERE id = ANY($1)', [otherIds]) : [];
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const unread = await q(`SELECT m.thread_id, count(*)::int AS n FROM dm_messages m
      LEFT JOIN dm_reads r ON r.thread_id = m.thread_id AND r.reader = $2
      WHERE m.thread_id = ANY($1) AND m.created_at > coalesce(r.last_read_at, 'epoch')
        AND ${u.as === 'admin' ? 'm.sender_admin IS NULL' : 'coalesce(m.sender_member, 0) <> $3'}
      GROUP BY m.thread_id`, u.as === 'admin' ? [ids, u.reader] : [ids, u.reader, u.member.id]);
  const un = Object.fromEntries(unread.map((x) => [x.thread_id, x.n]));
  return rows.map((r) => {
    const oid = u.as === 'admin' ? r.member_a : (r.kind === 'staff' ? null : (r.member_a === u.member.id ? r.member_b : r.member_a));
    const o = oid ? byId[oid] : null;
    return { id: r.id, kind: r.kind, with: u.as !== 'admin' && r.kind === 'staff' ? 'TWA Office' : label(o), withId: oid, place: o ? [o.city, o.state].filter(Boolean).join(', ') : '', lastAt: r.last_at, preview: r.last_preview, unread: un[r.id] || 0 };
  });
}
export async function canSee(u, t) {
  if (!t) return false;
  if (u.as === 'admin') return t.kind === 'staff';
  return t.member_a === u.member.id || t.member_b === u.member.id;
}
export async function addMessage(u, threadId, body) {
  const text = String(body || '').replace(/\r\n/g, '\n').trim().slice(0, 4000);
  if (!text) throw Object.assign(new Error('Write a message first.'), { status: 400 });
  // simple flood guard: 40 messages per 10 minutes per sender
  const recent = (await q(`SELECT count(*)::int AS n FROM dm_messages WHERE created_at > now() - interval '10 minutes' AND ${u.as === 'admin' ? 'sender_admin = $1' : 'sender_member = $1'}`, [u.as === 'admin' ? u.admin.id : u.member.id]))[0].n;
  if (recent >= 40) throw Object.assign(new Error('You\'re sending messages very quickly. Please wait a few minutes.'), { status: 429 });
  const m = (await q(`INSERT INTO dm_messages (thread_id, sender_member, sender_admin, body) VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
    [threadId, u.as === 'admin' ? null : u.member.id, u.as === 'admin' ? u.admin.id : null, text]))[0];
  await q(`UPDATE dm_threads SET last_at = $2, last_preview = $3 WHERE id = $1`, [threadId, m.created_at, text.replace(/\s+/g, ' ').slice(0, 140)]);
  await markRead(u, threadId);
  return m;
}
export async function markRead(u, threadId) {
  await q(`INSERT INTO dm_reads (thread_id, reader, last_read_at) VALUES ($1, $2, now()) ON CONFLICT (thread_id, reader) DO UPDATE SET last_read_at = now()`, [threadId, u.reader]);
}
export async function unreadCount(u) {
  return (await listThreads(u)).reduce((n, t) => n + t.unread, 0);
}
export { label };
