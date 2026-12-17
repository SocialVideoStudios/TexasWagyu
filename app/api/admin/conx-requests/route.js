import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// WagyuConX partnership requests from the pop-up (settings rows "conxreq:<time>-<ref>").
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT key, value FROM settings WHERE key LIKE 'conxreq:%' ORDER BY key DESC LIMIT 300`);
  return json({ requests: rows.map((r) => Object.assign({ key: r.key }, r.value)) });
});
// Body: { key, status } with status new | contacted | confirmed | declined, or { key, remove: true }
export const PATCH = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin();
  if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req), key = String(b.key || '');
  if (!/^conxreq:[\w-]+$/.test(key)) return fail('Unknown request.', 404);
  if (b.remove) { await q('DELETE FROM settings WHERE key = $1', [key]); return json({ ok: true }); }
  if (!['new', 'contacted', 'confirmed', 'declined'].includes(b.status)) return fail('Unknown status.');
  await q(`UPDATE settings SET value = value || $2::jsonb, updated_at = now() WHERE key = $1`, [key, JSON.stringify({ status: b.status, by: admin.email, statusAt: new Date().toISOString() })]);
  return json({ ok: true });
});
