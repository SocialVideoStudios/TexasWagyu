// TWA's membership year is the fiscal year July 1 – June 30. Every yearly membership runs through
// June 30, whenever in the year it was bought, and all memberships renew on July 1.
// Dates are worked out in Texas time (America/Chicago).
export function fiscalYearEnd(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric' }).formatToParts(now);
  const y = +parts.find((p) => p.type === 'year').value, m = +parts.find((p) => p.type === 'month').value;
  return (m >= 7 ? y + 1 : y) + '-06-30';
}
export const fiscalEndLabel = (now) => new Date(fiscalYearEnd(now) + 'T12:00:00-06:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });

// July 1 rollover: once per fiscal year, yearly members still marked Active who haven't paid for the new
// fiscal year become Expired. Lifetime and Honorary members (membership mentions either word) are never touched.
// Membership payments made on or after July 1 count for the new year; earlier ones don't (strict fiscal year).
// Runs at most once per year: the settings row "fy_rollover:<start>" claims it, so several servers can't double-run.
// Staff can still set anyone back to Active by hand afterwards; the rollover won't run again that year.
import { q } from './db.js';
let checkedDay = '';
export function fiscalYearStart(now = new Date()) { const end = fiscalYearEnd(now); return (Number(end.slice(0, 4)) - 1) + '-07-01'; }
export async function maybeRollover(now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  if (checkedDay === day) return null;
  checkedDay = day;
  const start = fiscalYearStart(now);
  if (start < '2027-07-01') return null; // the first rollover is July 1, 2027
  const claim = await q(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO NOTHING RETURNING key`,
    ['fy_rollover:' + start, JSON.stringify({ started: new Date().toISOString() })]);
  if (!claim.length) return null;
  const since = new Date(start + 'T00:00:00-05:00'); // midnight July 1, Texas (CDT)
  // Members on auto-renew are charged by Stripe on July 1 (lib/subscriptions.js); leave them Active.
  const { autoRenewingMemberIds, autoRenewingEmails } = await import('./subscriptions.js');
  const keepIds = await autoRenewingMemberIds(), keepEmails = await autoRenewingEmails();
  const rows = await q(`UPDATE members m SET status = 'Expired', updated_at = now(),
        changes = coalesce(m.changes, '{}'::jsonb) || jsonb_build_object('fiscalRollover', jsonb_build_object('from', 'Active', 'to', 'Expired', 'on', $2::text))
      WHERE m.status = 'Active' AND m.archived_at IS NULL AND coalesce(m.membership, '') !~* '(lifetime|honorary)'
        AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.kind = 'membership' AND p.status = 'paid' AND lower(p.email) = lower(m.email) AND p.paid_at >= $1)
        AND NOT (m.id = ANY($3::int[]) OR lower(m.email) = ANY($4::text[]))
      RETURNING m.id`, [since, start, keepIds, keepEmails]);
  await q(`UPDATE settings SET value = $2, updated_at = now() WHERE key = $1`, ['fy_rollover:' + start, JSON.stringify({ done: new Date().toISOString(), expired: rows.length })]);
  console.log('[fiscal] July 1 rollover', start, '→', rows.length, 'members marked Expired');
  return rows.length;
}
