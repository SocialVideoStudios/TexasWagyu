import { headers } from 'next/headers';
import { q, token } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { adminMember, cleanMemberEdit, locate } from '../../../../../lib/members.js';
import { stripeConfig, stripeApi, membershipPlans } from '../../../../../lib/stripe.js';
import { getSplits } from '../../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';

const TYPE = { preferred: 'Preferred', 'preferred-plus': 'Preferred Plus', lifetime: 'Lifetime' };
const money = (c) => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');

// Plans and prices for the phone sign-up form.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const plans = membershipPlans();
  const cfg = await stripeConfig();
  return json({ plans: Object.keys(TYPE).map((k) => ({ key: k, name: plans[k].name, note: plans[k].note, price: plans[k].price })), cards: !!cfg, mode: cfg ? cfg.mode : null });
});

// Staff sign a member up (for example over the phone), with an optional discount or for free.
// Body: member fields + { plan, discount: 'none'|'percent'|'amount'|'free', discountValue, payBy: 'card'|'offline', offlineMethod, note }
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req);
  const plan = membershipPlans()[b.plan];
  if (!plan || !TYPE[b.plan]) return fail('Choose a membership.');
  const { v, error } = cleanMemberEdit(Object.assign({}, b, { membership: TYPE[b.plan], status: 'Active' }));
  if (error) return fail(error);

  // Price after discount, worked out here so the form can't set its own price.
  const full = Math.round(plan.price * 100);
  const dv = Number(b.discountValue);
  let off = 0, label = '';
  if (b.discount === 'free') { off = full; label = 'Complimentary'; }
  else if (b.discount === 'percent') {
    if (!(dv > 0 && dv <= 100)) return fail('Enter a percent between 1 and 100.');
    off = Math.round(full * dv / 100); label = (Math.round(dv * 100) / 100) + '% off';
  } else if (b.discount === 'amount') {
    if (!(dv > 0)) return fail('Enter the dollar amount to take off.');
    off = Math.min(full, Math.round(dv * 100)); label = money(off) + ' off';
  }
  const total = full - off;
  const note = String(b.note || '').trim().slice(0, 300);
  const payBy = total === 0 ? 'free' : b.payBy === 'offline' ? 'offline' : 'card';
  const method = String(b.offlineMethod || 'Check').trim().slice(0, 40) || 'Check';
  if (payBy === 'card' && !v.email) return fail('Card payments need the member\'s email (Stripe sends their receipt there).');
  let cfg = null;
  if (payBy === 'card') { cfg = await stripeConfig(); if (!cfg) return fail('Card payments aren\'t switched on yet. Record it as paid by check or cash instead.', 503); }

  // Existing member with that email: renew/upgrade that record instead of making a duplicate.
  const by = a.name || a.email || 'Staff';
  const status = payBy === 'card' ? 'Check status' : 'Active';
  let m = v.email ? (await q('SELECT * FROM members WHERE lower(email) = $1 AND archived_at IS NULL ORDER BY id LIMIT 1', [v.email]))[0] : null;
  const existing = !!m;
  if (m) {
    m = (await q(`UPDATE members SET membership = $2, status = CASE WHEN $3 = 'Active' THEN 'Active' ELSE status END,
        name = coalesce(nullif(name, ''), $4), company = coalesce(nullif(company, ''), $5), phone = coalesce(nullif(phone, ''), $6),
        address1 = coalesce(nullif(address1, ''), $7), city = coalesce(nullif(city, ''), $8), state = coalesce(nullif(state, ''), $9), zip = coalesce(nullif(zip, ''), $10),
        invite_token = coalesce(invite_token, $11), edited_at = now(), edited_by = $12 WHERE id = $1 RETURNING *`,
      [m.id, v.membership, status, v.name, v.company, v.phone, v.address1, v.city, v.state, v.zip, token(), by]))[0];
  } else {
    const loc = await locate(v.zip, v.city, v.state, 0);
    m = (await q(`INSERT INTO members (name, company, email, phone, address1, address2, city, state, zip, membership, status, directory_listed, directory_contact, lat, lng, invite_token, edited_at, edited_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, now(), $17) RETURNING *`,
      [v.name, v.company, v.email, v.phone, v.address1, v.address2, v.city, v.state, v.zip, v.membership, status, v.directory_listed, v.directory_contact, loc ? loc.lat : null, loc ? loc.lng : null, token(), by]))[0];
  }

  const desc = plan.name + (label ? ' (' + label + ')' : '') + (payBy === 'offline' ? ' · paid by ' + method.toLowerCase() : '') + ' · phone sign-up';
  const meta = { plan: b.plan, mode: 'staff', memberId: m.id, by, fullCents: full, discount: label || null, note: note || null, payBy, method: payBy === 'offline' ? method : null };
  const name = m.name || m.company || '', email = m.email || '';
  let url = null, split = null;
  if (payBy !== 'card') {
    await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at) VALUES ('membership', $1, $2, $3, $4, $5, 'manual', $6, 'paid', now())`,
      ['MEM-' + b.plan, desc, name, email, total, JSON.stringify(meta)]);
    // A partner's share (e.g. AuWA for Preferred Plus) is only sent automatically on card payments.
    const s = (await getSplits())[b.plan];
    if (s && s.payee && Number(s.amount) > 0 && total > 0) split = 'This plan normally sends ' + money(Math.round(Number(s.amount) * 100)) + ' to a partner. That happens automatically only for card payments, so send it to them yourself for this one.';
  } else {
    const h = await headers();
    const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
    const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta) VALUES ('membership', $1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      ['MEM-' + b.plan, desc, name, email, total, cfg.mode, JSON.stringify(meta)]))[0];
    const params = {
      mode: 'payment', client_reference_id: String(pay.id), customer_email: email,
      success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}', cancel_url: site + '/?payment=cancelled',
      line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: total, product_data: { name: (plan.name + (label ? ' · ' + label : '')).slice(0, 250), description: plan.note } } } },
      metadata: { payment_id: String(pay.id), kind: 'membership', ref: 'MEM-' + b.plan },
      payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'membership', ref: 'MEM-' + b.plan }, description: 'Texas Wagyu Association · ' + plan.name + ' (phone sign-up)' },
    };
    let s;
    try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params); }
    catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('The member was saved, but Stripe couldn\'t start the payment: ' + e.message, 502); }
    await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
    url = s.url;
  }
  return json({ member: adminMember(m), existing, total: total / 100, full: full / 100, discount: label, payBy, method: payBy === 'offline' ? method : null, url, split, testMode: cfg ? cfg.mode === 'test' : false });
});
