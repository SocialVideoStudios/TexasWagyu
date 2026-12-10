import { headers } from 'next/headers';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { q } from '../../../../../lib/db.js';
import { stripeConfig, stripeApi } from '../../../../../lib/stripe.js';
import { createBooking, getConfig } from '../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';

// Public: book places. Saves the booking and its attendees (holding the places), then, when payments are on for the
// event, opens Stripe Checkout in the event's currency. With payments off it's saved as a preview booking.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const key = (await params).key, b = await readJson(req);
  const cfg = await getConfig(key); if (!cfg) return fail('Event not found.', 404);
  const staffTest = cfg.status !== 'open' && !!(await currentAdmin()); // staff can test before it opens
  if (staffTest) cfg.status = 'open';
  const r = await createBooking(key, b, staffTest ? { by: 'Staff test booking', allowDraft: true } : {});
  if (r.error) return json({ error: r.error, soldOut: !!r.soldOut }, 400);
  const bk = r.booking;
  if (bk.status !== 'pending') return json({ token: bk.token, ref: bk.ref, status: bk.status });
  const sc = await stripeConfig();
  if (!sc) { await q(`UPDATE reg_bookings SET status = 'preview' WHERE id = $1`, [bk.id]); return json({ token: bk.token, ref: bk.ref, status: 'preview' }); }
  const h = await headers();
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, currency, mode, meta) VALUES ('booking',$1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [bk.ref, cfg.event.title + ' registration · ' + r.basket.count + ' ' + (r.basket.count === 1 ? 'person' : 'people'), bk.buyer_name, bk.buyer_email, bk.total_cents, bk.currency, sc.mode,
     JSON.stringify({ bookingId: bk.id, eventKey: key, code: bk.code })]))[0];
  await q('UPDATE reg_bookings SET payment_id = $2 WHERE id = $1', [bk.id, pay.id]);
  const back = site + '/registration-preview.html?event=' + encodeURIComponent(key) + '&booking=' + bk.token;
  try {
    const s = await stripeApi(sc.secret, 'POST', 'checkout/sessions', {
      mode: 'payment', customer_email: bk.buyer_email, client_reference_id: bk.ref,
      success_url: back + '&session_id={CHECKOUT_SESSION_ID}', cancel_url: back + '&payment=cancelled',
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      line_items: Object.assign({}, r.basket.lines.map((l) => ({ quantity: l.qty, price_data: { currency: bk.currency, unit_amount: l.each,
        product_data: { name: cfg.event.title + ' · ' + l.name, description: (l.early ? 'Early-bird price' : 'Registration') + (l.off ? ' · code ' + bk.code : '') } } }))),
      metadata: { payment_id: String(pay.id), kind: 'booking', ref: bk.ref },
      payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'booking', ref: bk.ref }, description: 'Texas Wagyu Association · ' + cfg.event.title + ' registration ' + bk.ref },
    });
    await q('UPDATE payments SET stripe_session = $2 WHERE id = $1', [pay.id, s.id]);
    return json({ token: bk.token, ref: bk.ref, status: 'pending', url: s.url });
  } catch (e) {
    await q(`UPDATE reg_bookings SET status = 'cancelled', cancelled_at = now() WHERE id = $1`, [bk.id]);
    await q(`UPDATE payments SET status = 'failed' WHERE id = $1`, [pay.id]);
    return fail('Stripe couldn’t start the payment: ' + e.message, 502);
  }
});
