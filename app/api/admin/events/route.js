import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { eventOut, clip } from '../../../../lib/events.js';
export const dynamic = 'force-dynamic';

// Staff: every event with sign-up totals.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT e.*,
      count(r.id) FILTER (WHERE r.payment_status <> 'cancelled')::int AS signups,
      count(r.id) FILTER (WHERE r.payment_status = 'paid')::int AS paid,
      count(r.id) FILTER (WHERE r.payment_status = 'unpaid')::int AS unpaid,
      coalesce(sum(r.total_cents) FILTER (WHERE r.payment_status = 'paid'), 0)::int AS collected_cents,
      (SELECT coalesce(sum(p.app_fee_cents), 0)::int FROM payments p WHERE p.kind = 'event' AND p.status = 'paid' AND p.meta->>'event' = e.key) AS twa_fee_cents
    FROM events e LEFT JOIN event_registrations r ON r.event_key = e.key
    GROUP BY e.key ORDER BY e.sort_order, e.created_at`);
  return json({ events: rows.map((r) => Object.assign(eventOut(r), { signups: r.signups, paid: r.paid, unpaid: r.unpaid, collected: r.collected_cents / 100, payee: r.payee || '', feeType: r.fee_type, feeValue: Number(r.fee_value) || 0, twaShare: r.payee ? r.twa_fee_cents / 100 : r.collected_cents / 100 })) });
});

// Staff: add a new event. It starts as a draft (not shown on the public events page) until staff open it up.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const b = await readJson(req);
  const title = clip(b.title, 140) || 'New TWA event';
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'event';
  let key = base;
  for (let i = 2; (await q('SELECT 1 FROM events WHERE key = $1', [key])).length; i++) key = base.slice(0, 36) + '-' + i;
  const next = ((await q('SELECT coalesce(max(sort_order), 0)::int AS n FROM events WHERE sort_order < 999'))[0] || {}).n + 10;
  const row = (await q(`INSERT INTO events (key, title, status, sort_order, options) VALUES ($1, $2, 'draft', $3, $4) RETURNING *`,
    [key, title, next, JSON.stringify({ admissions: [{ name: 'General admission', price: 0, details: '' }], addons: [], sponsors: [] })]))[0];
  return json(eventOut(row));
});
