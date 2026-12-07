import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { unreadCount } from '../../../../lib/dm.js';
export const dynamic = 'force-dynamic';
// Red sidebar numbers. "Needs approval" counts stay until handled; "new" counts are since this staff member last opened that page.
const NEW = ['members', 'billing', 'events', 'email-list'];
export const GET = handler(async () => {
  const a = await currentAdmin(); if (!a) return fail('Please sign in.', 401);
  const seen = ((await q('SELECT seen FROM admins WHERE id = $1', [a.id]))[0] || {}).seen || {}, now = new Date().toISOString(), init = {};
  NEW.forEach((k) => { if (!seen[k]) init[k] = now; });
  if (Object.keys(init).length) { await q(`UPDATE admins SET seen = seen || $2::jsonb WHERE id = $1`, [a.id, JSON.stringify(init)]); Object.assign(seen, init); }
  const one = async (sql, p) => ((await q(sql, p))[0] || {}).n || 0;
  const out = {
    partners: await one(`SELECT (SELECT count(*) FROM offerings WHERE status = 'pending') + (SELECT count(*) FROM partners WHERE logo_status = 'pending') AS n`),
    members: await one(`SELECT count(*)::int AS n FROM members WHERE created_at > $1 AND archived_at IS NULL`, [seen.members]),
    billing: await one(`SELECT count(*)::int AS n FROM payments WHERE status = 'paid' AND coalesce(paid_at, created_at) > $1`, [seen.billing]),
    events: await one(`SELECT count(*)::int AS n FROM event_registrations WHERE created_at > $1`, [seen.events]),
    'email-list': await one(`SELECT count(*)::int AS n FROM email_subscribers WHERE imported_at IS NULL AND coalesce(opted_in_at, updated_at) > $1`, [seen['email-list']]),
    messages: await unreadCount({ as: 'admin', admin: a, reader: 'a:' + a.id }),
  };
  Object.keys(out).forEach((k) => { out[k] = Number(out[k]) || 0; });
  return json(out);
});
// POST {page}: this staff member has looked at that page.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Please sign in.', 401);
  const b = await readJson(req);
  if (!NEW.includes(b.page)) return json({ ok: true });
  await q(`UPDATE admins SET seen = seen || jsonb_build_object($2::text, now()) WHERE id = $1`, [a.id, b.page]);
  return json({ ok: true });
});
