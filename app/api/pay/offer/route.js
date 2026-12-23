import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { refreshAccount } from '../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';

// Buy one Industry Partner offer, paid straight to the partner (a direct charge on the partner's own Stripe account).
// The partner is the seller: their name is on the receipt, they pay Stripe's fees and handle refunds and disputes,
// and Stripe (not TWA) carries any losses. TWA keeps its % from Admin → Pricing as an application fee.
// Members only: the buyer must be signed in (just joined counts: joining signs you in).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Please log in to your TWA member account to buy member offers.', 401);
  if (!['Active', 'Check status'].includes(m.status)) return fail('Member offers are for active TWA members. Renew your membership first.', 403);
  const cfg = await stripeConfig();
  if (!cfg) return fail('Card payments aren\'t switched on yet.', 503);
  const b = await readJson(req);
  const id = String(b.offeringId || '').slice(0, 80);
  const r = (await q(`SELECT o.*, p.company, p.paid_until, p.stripe_account, p.stripe_mode, p.stripe_state FROM offerings o JOIN partners p ON p.id = o.partner_id
                      WHERE o.id = $1 AND o.status = 'approved'`, [id]))[0];
  const today = new Date().toISOString().slice(0, 10);
  if (!r || !r.paid_until || new Date(r.paid_until) < new Date() || (r.expires && r.expires < today)) return fail('This offer isn\'t available any more.', 404);
  const price = Number(String(r.price || '').replace(/[$,]/g, '')) || 0;
  if (!(price > 0 && (r.price_period || 'once') === 'once')) return fail('This offer isn\'t bought online. See how to redeem it on the offer.', 400);
  let st = r.stripe_state || {};
  if (r.stripe_account && r.stripe_mode === cfg.mode && !st.chargesEnabled) { // saved status may be stale: ask Stripe
    try { st = await refreshAccount(cfg.secret, r.stripe_account, stripeApi); await q('UPDATE partners SET stripe_state = $2 WHERE id = $1', [r.partner_id, JSON.stringify(st)]); } catch (e) {}
  }
  if (!(r.stripe_account && r.stripe_mode === cfg.mode && st.chargesEnabled))
    return fail((r.company || 'This partner') + ' can\'t take card payments through TWA yet. Contact them directly to buy “' + r.title + '”.', 409);

  const { loadPartnerPrices, PARTNER_PRICES } = await import('../../../../lib/partner-billing.js');
  await loadPartnerPrices();
  const pct = Math.min(100, Math.max(0, Number(PARTNER_PRICES.productPct) || 0));
  const cents = Math.round(price * 100), fee = Math.round(cents * pct / 100);
  const ref = 'OFFER-' + r.id;
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, account, app_fee_cents)
      VALUES ('offer', $1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [ref, (r.company ? r.company + ' · ' : '') + r.title, m.name || '', m.email || '', cents, cfg.mode,
      JSON.stringify({ offeringId: r.id, partnerId: r.partner_id, memberId: m.id, payout: r.company || '', direct: true, afterPayment: b.afterPayment || null }), r.stripe_account, fee]))[0];
  await q(`INSERT INTO payment_items (payment_id, offering_id, partner_id, partner_name, title, amount_cents, fee_cents, transfer_id) VALUES ($1,$2,$3,$4,$5,$6,$7,'direct')`,
    [pay.id, r.id, r.partner_id, r.company || '', r.title, cents, fee]);

  const h = await headers();
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  const params = {
    mode: 'payment', client_reference_id: String(pay.id), customer_email: m.email || undefined,
    success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: site + '/member-benefits.html?payment=cancelled#offer-' + encodeURIComponent(r.id),
    line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: cents, product_data: { name: r.title.slice(0, 250), description: ('TWA member offer from ' + (r.company || 'an Industry Partner')).slice(0, 250) } } } },
    metadata: { payment_id: String(pay.id), kind: 'offer', ref },
    payment_intent_data: Object.assign({ metadata: { payment_id: String(pay.id), kind: 'offer', ref, twa_member_id: String(m.id) }, description: 'TWA member offer · ' + r.title.slice(0, 180) }, fee > 0 ? { application_fee_amount: fee } : {}),
  };
  let s;
  try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params, r.stripe_account); }
  catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
  await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
  return json({ url: s.url });
});
