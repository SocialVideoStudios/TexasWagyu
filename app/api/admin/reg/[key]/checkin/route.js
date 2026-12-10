import { staffFor } from '../../../../../../lib/reg-demo.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { q } from '../../../../../../lib/db.js';
import { attendeeOut, logChange, ADMITS, tx } from '../../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Staff check-in desk: look up a ticket code (from the QR) and check the person in. Says clearly when a ticket is for
// another event, cancelled, unpaid or already used.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const key = (await params).key;
  const admin = await staffFor(key); if (!admin) return fail('Not signed in', 401);
  const _k = key, b = await readJson(req);
  const raw = String(b.code || '').trim().toUpperCase();
  const code = (raw.match(/[A-Z0-9]{8}$/) || [raw])[0];
  const a = (await q(`SELECT a.*, bk.status AS booking_status, bk.ref FROM reg_attendees a JOIN reg_bookings bk ON bk.id = a.booking_id WHERE a.code = $1`, [code]))[0];
  if (!a) return json({ result: 'unknown', message: 'No ticket with code ' + code + '.' });
  const out = Object.assign(attendeeOut(a), { ref: a.ref, bookingStatus: a.booking_status });
  if (a.event_key !== key) return json({ result: 'wrong-event', message: 'This ticket is for a different event.', attendee: out });
  if (a.status !== 'active') return json({ result: 'cancelled', message: 'This ticket was cancelled.', attendee: out });
  if (!ADMITS.includes(a.booking_status)) return json({ result: 'unpaid', message: 'Booking ' + a.ref + ' is ' + a.booking_status + ' (not paid).', attendee: out });
  if (a.checked_in_at) return json({ result: 'already', message: 'Already checked in' + (a.checked_in_by ? ' by ' + a.checked_in_by : '') + '.', attendee: out });
  if (b.lookup) return json({ result: 'ok', message: 'Valid ticket.', attendee: out });
  const by = admin.name || admin.email;
  await tx(async (x) => { await x(`UPDATE reg_attendees SET checked_in_at = now(), checked_in_by = $2 WHERE id = $1`, [a.id, by]); await logChange(x, a.id, by, 'Checked in'); });
  out.checkedInAt = new Date().toISOString(); out.checkedInBy = by;
  return json({ result: 'checked-in', message: 'Checked in.', attendee: out });
});
