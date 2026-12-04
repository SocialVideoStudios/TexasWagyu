import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { eventOut } from '../../../../lib/events.js';
export const dynamic = 'force-dynamic';

// Staff: every event with sign-up totals.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q(`SELECT e.*,
      count(r.id) FILTER (WHERE r.payment_status <> 'cancelled')::int AS signups,
      count(r.id) FILTER (WHERE r.payment_status = 'paid')::int AS paid,
      count(r.id) FILTER (WHERE r.payment_status = 'unpaid')::int AS unpaid,
      coalesce(sum(r.total_cents) FILTER (WHERE r.payment_status = 'paid'), 0)::int AS collected_cents
    FROM events e LEFT JOIN event_registrations r ON r.event_key = e.key
    GROUP BY e.key ORDER BY e.sort_order, e.created_at`);
  return json({ events: rows.map((r) => Object.assign(eventOut(r), { signups: r.signups, paid: r.paid, unpaid: r.unpaid, collected: r.collected_cents / 100 })) });
});
