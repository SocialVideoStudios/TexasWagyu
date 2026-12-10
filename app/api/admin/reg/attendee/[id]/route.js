import { staffFor } from '../../../../../../lib/reg-demo.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { q } from '../../../../../../lib/db.js';
import { getConfig, cleanAttendee, relaxed, logChange, attendeeOut, tx } from '../../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Staff: change one attendee. action: 'edit' (details/type), 'transfer' (give the place to someone else: new ticket code),
// 'cancel', 'restore', 'checkin', 'undo-checkin'.
export const PATCH = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const id = parseInt((await params).id, 10), b = await readJson(req);
  const a = (await q('SELECT * FROM reg_attendees WHERE id = $1', [id]))[0];
  const admin = await staffFor(a ? a.event_key : ''); if (!admin) return fail('Not signed in', 401);
  if (!a) return fail('Attendee not found.', 404);
  const by = admin.name || admin.email;
  const cfg = await getConfig(a.event_key);
  const r = await tx(async (x) => {
    if (b.action === 'edit' || b.action === 'transfer') {
      const c = cleanAttendee(b.attendee || {}, relaxed(cfg), 0);
      if (c.error) return c;
      const v = c.v, type = v.type || a.attendee_type;
      const changed = [];
      const map = { first: 'first_name', last: 'last_name', email: 'email', badgeName: 'badge_name', title: 'title', company: 'company', country: 'country', phone: 'phone', dietary: 'dietary', accessibility: 'accessibility' };
      for (const [k, col] of Object.entries(map)) if ((v[k] || '') !== (a[col] || '') && !(k === 'badgeName' && !v[k])) changed.push(k);
      const transfer = b.action === 'transfer';
      let newCode = a.code;
      if (transfer) { for (;;) { newCode = Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''); if (!(await x('SELECT 1 FROM reg_attendees WHERE code = $1', [newCode])).length) break; } }
      await x(`UPDATE reg_attendees SET first_name=$2, last_name=$3, email=$4, badge_name=$5, title=$6, company=$7, country=$8, phone=$9, dietary=$10, accessibility=$11, attendee_type=$12, answers=$13, code=$14, checked_in_at = CASE WHEN $15 THEN NULL ELSE checked_in_at END, checked_in_by = CASE WHEN $15 THEN NULL ELSE checked_in_by END, updated_at=now() WHERE id=$1`,
        [id, v.first, v.last, v.email, v.badgeName || (v.first + ' ' + v.last), v.title, v.company, v.country, v.phone, v.dietary, v.accessibility, type, JSON.stringify(v.answers), newCode, transfer]);
      await logChange(x, id, by, transfer ? 'Transferred from ' + a.first_name + ' ' + a.last_name + ' (' + a.email + ') to ' + v.first + ' ' + v.last + ' (' + v.email + '); new ticket code issued'
        : 'Edited' + (changed.length ? ': ' + changed.join(', ') : '') + (type !== a.attendee_type ? (changed.length ? '; ' : ': ') + 'type ' + a.attendee_type + ' → ' + type : ''));
    } else if (b.action === 'cancel') {
      if (a.status === 'cancelled') return { error: 'Already cancelled.' };
      await x(`UPDATE reg_attendees SET status = 'cancelled', updated_at = now() WHERE id = $1`, [id]); await logChange(x, id, by, 'Cancelled');
      // If everyone in the booking is cancelled, the booking is too (refunds are a separate step).
      const left = (await x(`SELECT count(*)::int AS n FROM reg_attendees WHERE booking_id = $1 AND status = 'active'`, [a.booking_id]))[0].n;
      if (!left) await x(`UPDATE reg_bookings SET status = CASE WHEN status IN ('paid','refunded') THEN status ELSE 'cancelled' END, cancelled_at = now(), updated_at = now() WHERE id = $1`, [a.booking_id]);
    } else if (b.action === 'restore') {
      await x(`UPDATE reg_attendees SET status = 'active', updated_at = now() WHERE id = $1`, [id]); await logChange(x, id, by, 'Restored');
    } else if (b.action === 'checkin' || b.action === 'undo-checkin') {
      const on = b.action === 'checkin';
      await x(`UPDATE reg_attendees SET checked_in_at = ${on ? 'now()' : 'NULL'}, checked_in_by = $2, updated_at = now() WHERE id = $1`, [id, on ? by : null]);
      await logChange(x, id, by, on ? 'Checked in' : 'Check-in undone');
    } else return { error: 'Unknown action.' };
    return {};
  });
  if (r.error) return fail(r.error);
  return json({ attendee: attendeeOut((await q('SELECT * FROM reg_attendees WHERE id = $1', [id]))[0]) });
});
