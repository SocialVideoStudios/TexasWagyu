import { q } from '../../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { getEvent, regOut, clip, PAY } from '../../../../../../lib/events.js';
export const dynamic = 'force-dynamic';

// Staff: everyone who signed up for an event.
export const GET = handler(async (req, { params }) => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { key } = await params;
  if (!(await getEvent(key))) return fail('Event not found', 404);
  const rows = await q(`SELECT r.*, EXISTS (SELECT 1 FROM members m WHERE lower(m.email) = lower(r.email) AND r.email <> '') AS is_member
    FROM event_registrations r WHERE r.event_key = $1 ORDER BY r.created_at DESC`, [key]);
  return json({ registrations: rows.map(regOut) });
});

// Staff: change a sign-up's payment status or notes. Body: { id, paymentStatus?, notes? }
export const PATCH = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { key } = await params;
  const b = await readJson(req);
  const id = Number.parseInt(b.id, 10);
  const cur = (await q('SELECT * FROM event_registrations WHERE id = $1 AND event_key = $2', [id, key]))[0];
  if (!cur) return fail('Sign-up not found', 404);
  const status = PAY.includes(b.paymentStatus) ? b.paymentStatus : cur.payment_status;
  const notes = b.notes == null ? cur.notes : clip(b.notes, 1000);
  const rows = await q(`UPDATE event_registrations SET payment_status=$2, notes=$3,
      paid_at = CASE WHEN $2 = 'paid' THEN coalesce(paid_at, now()) WHEN $2 IN ('unpaid','no_charge') THEN NULL ELSE paid_at END,
      updated_at=now() WHERE id=$1 RETURNING *`, [id, status, notes]);
  return json(regOut(rows[0]));
});
