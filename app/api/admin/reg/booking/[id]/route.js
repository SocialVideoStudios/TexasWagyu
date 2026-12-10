import { staffFor } from '../../../../../../lib/reg-demo.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { q } from '../../../../../../lib/db.js';
import { stripeConfig, stripeApi } from '../../../../../../lib/stripe.js';
import { logChange, tx } from '../../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Staff: booking actions. 'cancel' (all attendees), 'mark-paid' (paid by cheque/transfer), 'refund' (card bookings,
// full or part, through Stripe), 'note' (staff notes), 'buyer' (fix the booker's details).
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const id = parseInt((await params).id, 10), b = await readJson(req);
  const bk = (await q('SELECT * FROM reg_bookings WHERE id = $1', [id]))[0];
  const admin = await staffFor(bk ? bk.event_key : ''); if (!admin) return fail('Not signed in', 401);
  if (!bk) return fail('Booking not found.', 404);
  const by = admin.name || admin.email;
  const att = await q('SELECT id FROM reg_attendees WHERE booking_id = $1', [id]);
  const logAll = (x, msg) => Promise.all(att.map((a) => logChange(x, a.id, by, msg)));
  if (b.action === 'note') { await q('UPDATE reg_bookings SET notes = $2, updated_at = now() WHERE id = $1', [id, String(b.notes || '').slice(0, 2000)]); return json({ ok: true }); }
  if (b.action === 'buyer') {
    const name = String(b.name || '').trim().slice(0, 120), email = String(b.email || '').trim().toLowerCase().slice(0, 200);
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return fail('Enter the booker’s name and a valid email.');
    await q('UPDATE reg_bookings SET buyer_name=$2, buyer_email=$3, buyer_phone=$4, buyer_org=$5, updated_at=now() WHERE id=$1', [id, name, email, String(b.phone || '').slice(0, 40), String(b.org || '').slice(0, 120)]);
    return json({ ok: true });
  }
  if (b.action === 'cancel') {
    await tx(async (x) => { await x(`UPDATE reg_attendees SET status = 'cancelled', updated_at = now() WHERE booking_id = $1 AND status = 'active'`, [id]);
      await x(`UPDATE reg_bookings SET status = CASE WHEN status IN ('paid','refunded') THEN status ELSE 'cancelled' END, cancelled_at = now(), updated_at = now() WHERE id = $1`, [id]);
      await logAll(x, 'Booking ' + bk.ref + ' cancelled'); });
    return json({ ok: true, note: bk.status === 'paid' ? 'Places released. This booking was paid by card, so use Refund if money should go back.' : '' });
  }
  if (b.action === 'mark-paid') {
    if (!['pending', 'preview', 'cancelled'].includes(bk.status)) return fail('This booking is already ' + bk.status + '.');
    await tx(async (x) => { await x(`UPDATE reg_bookings SET status = 'offline', paid_at = now(), notes = trim(coalesce(notes,'') || E'\n' || $2), updated_at = now() WHERE id = $1`, [id, 'Marked paid by ' + by + (b.how ? ' (' + String(b.how).slice(0, 100) + ')' : '')]);
      await x(`UPDATE reg_attendees SET status = 'active' WHERE booking_id = $1 AND status = 'cancelled' AND $2`, [id, bk.status === 'cancelled']);
      await logAll(x, 'Marked paid' + (b.how ? ' (' + String(b.how).slice(0, 100) + ')' : '')); });
    return json({ ok: true });
  }
  if (b.action === 'refund') {
    if (bk.status !== 'paid') return fail(bk.status === 'offline' ? 'This was paid offline; refund it the same way and cancel the booking.' : 'Only bookings paid by card can be refunded here.');
    const left = bk.total_cents - bk.refunded_cents;
    const amt = b.amount === '' || b.amount == null ? left : Math.round(Number(b.amount) * 100);
    if (!(amt > 0) || amt > left) return fail('Refund between ' + (bk.currency === 'aud' ? 'A$' : '$') + '0.01 and ' + (left / 100).toFixed(2) + '.');
    const pay = (await q('SELECT * FROM payments WHERE id = $1', [bk.payment_id]))[0];
    if (!pay || !pay.stripe_payment_intent) return fail('Couldn’t find the card payment for this booking.');
    const sc = await stripeConfig(); if (!sc) return fail('Stripe isn’t connected.');
    try { await stripeApi(sc.secret, 'POST', 'refunds', { payment_intent: pay.stripe_payment_intent, amount: amt, metadata: { booking: bk.ref, by } }); }
    catch (e) { return fail('Stripe refused the refund: ' + e.message, 502); }
    const full = bk.refunded_cents + amt >= bk.total_cents;
    await tx(async (x) => {
      await x(`UPDATE reg_bookings SET refunded_cents = refunded_cents + $2, status = CASE WHEN $3 THEN 'refunded' ELSE status END, updated_at = now() WHERE id = $1`, [id, amt, full]);
      if (full && b.cancel !== false) await x(`UPDATE reg_attendees SET status = 'cancelled', updated_at = now() WHERE booking_id = $1`, [id]);
      if (full) await x(`UPDATE payments SET status = 'refunded', updated_at = now() WHERE id = $1`, [pay.id]);
      await logAll(x, 'Refunded ' + (bk.currency === 'aud' ? 'A$' : '$') + (amt / 100).toFixed(2) + (full ? ' (full)' : ' (part)'));
    });
    return json({ ok: true });
  }
  return fail('Unknown action.');
});
