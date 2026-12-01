import { q, token } from '../../../../lib/db.js';
import { currentAdmin, sha256, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';

// List staff accounts and pending invitations.
export const GET = handler(async () => {
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const staff = await q('SELECT id, email, name, created_at FROM admins ORDER BY created_at');
  const invites = await q(`SELECT i.id, i.email, i.name, i.expires_at, i.created_at, a.name AS invited_by FROM staff_invites i
                           LEFT JOIN admins a ON a.id = i.created_by WHERE i.used_at IS NULL AND i.expires_at > now() ORDER BY i.created_at DESC`);
  return json({ me: me.id, staff: staff.map((s) => ({ ...s, isMe: s.id === me.id })), invites });
});

// Invite a new staff member. Returns a one-time link to give them (shown only once).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const me = await currentAdmin();
  if (!me) return fail('Not signed in', 401);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim().slice(0, 120);
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address.');
  if ((await q('SELECT 1 FROM admins WHERE email = $1', [email]))[0]) return fail('That person already has a staff account.');
  await q('UPDATE staff_invites SET expires_at = now() WHERE email = $1 AND used_at IS NULL', [email]);
  const t = token(24);
  await q(`INSERT INTO staff_invites (token_hash, email, name, created_by, expires_at) VALUES ($1,$2,$3,$4, now() + interval '7 days')`, [sha256(t), email, name, me.id]);
  return json({ ok: true, token: t, email, name });
});
