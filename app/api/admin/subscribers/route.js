import { q, getPool } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';

const STATUSES = ['subscribed', 'unsubscribed', 'cleaned'];
const clip = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);
const when = (v) => { const d = v ? new Date(String(v).replace(' ', 'T') + (/[zZ+]/.test(String(v)) ? '' : 'Z')) : null; return d && !isNaN(d) ? d.toISOString() : null; };

// Email list for staff. Never public: requires a staff session.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT s.id, s.email, s.first_name, s.last_name, s.status, s.rating, s.source, s.country, s.region, s.tags,
      (s.is_member OR m.id IS NOT NULL) AS is_member, s.opted_in_at, s.status_changed_at, s.reason, s.campaign, s.imported_at
    FROM email_subscribers s LEFT JOIN LATERAL (SELECT id FROM members WHERE lower(email) = lower(s.email) LIMIT 1) m ON TRUE
    ORDER BY s.status, lower(s.email)`);
  const last = (await q('SELECT max(imported_at) AS at FROM email_subscribers'))[0];
  return json({ subscribers: rows, importedAt: last && last.at });
});

// Import a Mailchimp audience export. Body: { rows: [{ email, first_name, last_name, status, ... }] }.
// Existing addresses are updated in place, so re-importing a newer export is safe.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const b = await readJson(req);
  const rows = Array.isArray(b.rows) ? b.rows.slice(0, 50000) : [];
  if (!rows.length) return fail('No contacts found in that file.');
  const client = await getPool().connect();
  const counts = { subscribed: 0, unsubscribed: 0, cleaned: 0, skipped: 0 };
  try {
    await client.query('BEGIN');
    for (const r of rows) {
      const email = clip(r.email, 254).toLowerCase(), status = STATUSES.includes(r.status) ? r.status : null;
      if (!/^\S+@\S+\.\S+$/.test(email) || !status) { counts.skipped++; continue; }
      const rating = Number.parseInt(r.rating, 10);
      await client.query(`INSERT INTO email_subscribers (email, first_name, last_name, status, rating, source, country, region, tags, is_member, opted_in_at, status_changed_at, reason, campaign)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        ON CONFLICT (lower(email)) DO UPDATE SET first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name, status = EXCLUDED.status,
          rating = EXCLUDED.rating, source = EXCLUDED.source, country = EXCLUDED.country, region = EXCLUDED.region, tags = EXCLUDED.tags,
          is_member = EXCLUDED.is_member, opted_in_at = EXCLUDED.opted_in_at, status_changed_at = EXCLUDED.status_changed_at,
          reason = EXCLUDED.reason, campaign = EXCLUDED.campaign, imported_at = now(), updated_at = now()`,
        [email, clip(r.first_name, 120), clip(r.last_name, 120), status, Number.isFinite(rating) ? rating : null, clip(r.source, 120),
         clip(r.country, 8).toUpperCase(), clip(r.region, 40).toUpperCase(), clip(r.tags, 200), !!r.is_member,
         when(r.opted_in_at), when(r.status_changed_at), clip(r.reason, 200), clip(r.campaign, 240)]);
      counts[status]++;
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  return json({ ok: true, counts });
});
