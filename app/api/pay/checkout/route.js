import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentMember } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { blocked, failed } from '../../../../lib/throttle.js';
import { stripeConfig, stripeApi, membershipPlans, PARTNER_FEE } from '../../../../lib/stripe.js';
export const dynamic = 'force-dynamic';

const clip = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);

// Starts a Stripe Checkout payment. Prices always come from the server. Body:
//  { kind: 'membership', plan, name, email, mode?, herdyard? } | { kind: 'event', ref } | { kind: 'partner' }
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const cfg = await stripeConfig();
  if (!cfg) return fail('Card payments aren\'t switched on yet.', 503);
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const host = h.get('x-forwarded-host') || h.get('host');
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + host;
  const b = await readJson(req);
  if (blocked('pay:' + ip, 'pay:' + ip)) return fail('Too many tries. Please wait a few minutes.', 429);
  failed('pay:' + ip, 'pay:' + ip);

  let item, name = '', email = '', ref = '', meta = {}, back = '/', extra = null;
  if (b.kind === 'membership') {
    const plan = membershipPlans()[b.plan];
    if (!plan) return fail('Please choose a membership.');
    name = clip(b.name, 120); email = clip(b.email, 254).toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter your name and email.');
    item = { name: plan.name, description: plan.note, amount: plan.price };
    meta = { plan: b.plan, mode: clip(b.mode, 20) || 'join', herdyard: !!b.herdyard, herdyardSites: !!b.herdyardSites };
    ref = 'MEM-' + b.plan; back = '/?join=1';
    if (b.conxRef) { // WagyuConX options picked during joining are paid in the same checkout
      const r = (await q(`SELECT r.*, e.title FROM event_registrations r JOIN events e ON e.key = r.event_key WHERE r.ref = $1 AND lower(r.email) = $2`, [clip(b.conxRef, 40), email]))[0];
      if (r && r.payment_status !== 'paid' && r.total_cents > 0) {
        extra = { name: r.title + ' · ' + (r.items || []).filter((i) => i.price > 0).map((i) => i.name).join(', ').slice(0, 200), description: 'Sign-up ' + r.ref, amount: r.total_cents / 100 };
        meta.conxRef = r.ref;
      }
    }
  } else if (b.kind === 'event') {
    const r = (await q(`SELECT r.*, e.title FROM event_registrations r JOIN events e ON e.key = r.event_key WHERE r.ref = $1`, [clip(b.ref, 40)]))[0];
    if (!r) return fail('That sign-up wasn\'t found.', 404);
    if (r.payment_status === 'paid') return fail('This sign-up is already paid.');
    if (!r.total_cents) return fail('Nothing to pay for this sign-up.');
    name = r.name; email = r.email; ref = r.ref; meta = { event: r.event_key };
    item = { name: r.title + ' · ' + (r.items || []).map((i) => i.name).join(', ').slice(0, 200), description: 'Sign-up ' + r.ref, amount: r.total_cents / 100 };
    back = '/events.html';
  } else if (b.kind === 'partner') {
    const m = await currentMember();
    if (!m) return fail('Please sign in first.', 401);
    name = m.name || m.company || ''; email = m.email || ''; meta = { memberId: m.id }; ref = 'PARTNER-' + m.id;
    item = { name: 'TWA Industry Partner · 1 year', description: m.company || '', amount: PARTNER_FEE };
    back = '/member-dashboard.html';
  } else return fail('Unknown payment.');

  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [b.kind, ref, item.name + (extra ? ' + ' + extra.name : ''), name, email, Math.round((item.amount + (extra ? extra.amount : 0)) * 100), cfg.mode, JSON.stringify(meta)]))[0];
  const params = {
    mode: 'payment', client_reference_id: String(pay.id), customer_email: email || undefined,
    success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: site + back + (back.includes('?') ? '&' : '?') + 'payment=cancelled',
    line_items: Object.assign({}, [item].concat(extra ? [extra] : []).map((it) => ({ quantity: 1, price_data: { currency: 'usd', unit_amount: Math.round(it.amount * 100), product_data: { name: it.name.slice(0, 250), description: it.description ? it.description.slice(0, 250) : undefined } } }))),
    metadata: { payment_id: String(pay.id), kind: b.kind, ref },
    payment_intent_data: { metadata: { payment_id: String(pay.id), kind: b.kind, ref }, description: 'Texas Wagyu Association · ' + item.name.slice(0, 200) },
  };
  let s;
  try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params); }
  catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
  await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
  return json({ url: s.url });
});
