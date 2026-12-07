import { q } from '../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { who, listThreads, addMessage } from '../../../lib/dm.js';
export const dynamic = 'force-dynamic';
// GET ?as=member|admin: my conversations.  POST {to: memberId | 'staff', body}: start (or continue) a conversation.
export const GET = handler(async (req) => {
  const u = await who(req); if (!u) return fail('Please sign in.', 401);
  const threads = await listThreads(u);
  return json({ as: u.as, threads, unread: threads.reduce((n, t) => n + t.unread, 0) });
});
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const u = await who(req); if (!u) return fail('Please sign in.', 401);
  const b = await readJson(req);
  let t;
  if (u.as === 'admin') {
    const mid = parseInt(b.to, 10);
    const m = mid ? (await q('SELECT id FROM members WHERE id = $1', [mid]))[0] : null;
    if (!m) return fail('Choose a member to message.');
    t = (await q(`INSERT INTO dm_threads (kind, member_a) VALUES ('staff', $1) ON CONFLICT (member_a) WHERE kind = 'staff' DO UPDATE SET member_a = EXCLUDED.member_a RETURNING *`, [m.id]))[0];
  } else if (b.to === 'staff') {
    t = (await q(`INSERT INTO dm_threads (kind, member_a) VALUES ('staff', $1) ON CONFLICT (member_a) WHERE kind = 'staff' DO UPDATE SET member_a = EXCLUDED.member_a RETURNING *`, [u.member.id]))[0];
  } else {
    const mid = parseInt(b.to, 10);
    if (!mid || mid === u.member.id) return fail('Choose a member to message.');
    // members can message other current members who are listed in the directory
    const m = (await q(`SELECT id FROM members WHERE id = $1 AND status IN ('Active', 'Check status') AND directory_listed AND archived_at IS NULL`, [mid]))[0];
    if (!m) return fail('That member can\'t receive messages.');
    const a = Math.min(u.member.id, m.id), c = Math.max(u.member.id, m.id);
    t = (await q(`INSERT INTO dm_threads (kind, member_a, member_b) VALUES ('member', $1, $2) ON CONFLICT (member_a, member_b) WHERE kind = 'member' DO UPDATE SET member_a = EXCLUDED.member_a RETURNING *`, [a, c]))[0];
  }
  if (String(b.body || '').trim()) await addMessage(u, t.id, b.body);
  return json({ ok: true, id: t.id });
});
