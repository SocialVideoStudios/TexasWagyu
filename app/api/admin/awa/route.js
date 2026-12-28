import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { awaConfig, emailApplication, getApplication, patchApplication, AWA_DEFAULT_TO } from '../../../../lib/awa.js';
export const dynamic = 'force-dynamic';
// Admin → AuWA: applications for the joint TWA + AuWA membership, and where they're emailed.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT value FROM settings WHERE key LIKE 'awaapp:%' ORDER BY key DESC LIMIT 500`);
  let mail = false; try { const { mailConfig } = await import('../../../../lib/mailer.js'); mail = !!(await mailConfig()); } catch (e) {}
  return json({ applications: rows.map((r) => r.value), config: await awaConfig(), emailConnected: mail, defaultTo: AWA_DEFAULT_TO });
});
// { to } sets the AuWA address.
export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin(); if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req), to = String(b.to || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return fail('Please enter a valid email address.');
  await q(`INSERT INTO settings (key, value, updated_at) VALUES ('awa_cfg', $1, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [JSON.stringify({ to, by: admin.email })]);
  return json({ ok: true, to });
});
// { id, action: 'email' } resends to AuWA; { id, note } saves a staff note; { id, remove: true } deletes.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin(); if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req), a = await getApplication(b.id);
  if (!a) return fail('Application not found.', 404);
  if (b.remove) { await q(`DELETE FROM settings WHERE key = $1`, ['awaapp:' + a.id]); return json({ ok: true }); }
  if (b.action === 'email') { const r = await emailApplication(a.id); return r.ok ? json(r) : fail(r.error, 502); }
  if (typeof b.note === 'string') { await patchApplication(a.id, { note: b.note.slice(0, 2000), noteBy: admin.email }); return json({ ok: true }); }
  return fail('Nothing to do.');
});
