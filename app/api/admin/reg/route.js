import { ensureDemo, DEMO_KEY } from '../../../../lib/reg-demo.js';
import { q } from '../../../../lib/db.js';
import { json, fail, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Staff: events with their registration status and numbers.
export const GET = handler(async () => {
  const admin = await currentAdmin();
  await ensureDemo();
  const rows = await q(`SELECT e.key, e.title, e.when_text, coalesce(r.status, 'not set up') AS status, coalesce(r.payments_on, false) AS payments_on,
      (SELECT count(*)::int FROM reg_attendees a JOIN reg_bookings b ON b.id = a.booking_id WHERE a.event_key = e.key AND a.status = 'active' AND b.status IN ('paid','free','comp','offline','preview')) AS people
    FROM events e LEFT JOIN reg_events r ON r.event_key = e.key ORDER BY e.sort_order, e.title`);
  return json({ admin: !!admin, demoKey: DEMO_KEY, events: rows.filter((r) => admin || r.key === DEMO_KEY).map((r) => ({ key: r.key, title: r.title, when: r.when_text, status: r.status, paymentsOn: r.payments_on, people: r.people })) });
});
