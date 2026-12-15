import { loadPartnerPrices } from '../../../../lib/partner-billing.js';
import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentMember } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { blocked, failed } from '../../../../lib/throttle.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { membershipPlans } from '../../../../lib/pricing.js';
import { fiscalYearEnd } from '../../../../lib/fiscal.js';
import { nextJulyFirst, customerFor, subRows, LIVE_STATUSES } from '../../../../lib/subscriptions.js';
import { quote, recordPartnerCharge, memberPartner, newPartnerCompany } from '../../../../lib/partner-billing.js';
import { loadPartners } from '../../../../lib/partners.js';
import { payoutFor, feeCents } from '../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';

const clip = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);

// Starts a Stripe Checkout payment. Prices always come from the server. Body:
//  { kind: 'membership', plan, name, email, mode?, herdyard? } | { kind: 'event', ref } | { kind: 'partner' }
export const POST = handler(async (req) => {
  await loadPartnerPrices();
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const cfg = await stripeConfig();
  const noCards = () => fail('Card payments aren\'t switched on yet.', 503);
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const host = h.get('x-forwarded-host') || h.get('host');
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + host;
  const b = await readJson(req);
  if (!cfg && b.kind !== 'partner') return noCards();
  if (blocked('pay:' + ip, 'pay:' + ip)) return fail('Too many tries. Please wait a few minutes.', 429);
  failed('pay:' + ip, 'pay:' + ip);

  let item, name = '', email = '', ref = '', meta = {}, back = '/', extra = null, payout = null, appFee = null, offerLines = [], offerItems = [];
  let auto = null; // auto-renew: { kind, cents, name, anchor?, memberId, partnerId? }
  if (b.kind === 'membership') {
    const plan = (await membershipPlans())[b.plan];
    if (!plan || (!plan.visible && b.mode !== 'renew')) return fail('Please choose a membership.');
    name = clip(b.name, 120); email = clip(b.email, 254).toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter your name and email.');
    if ((b.mode || 'join') === 'join') { // an active member shouldn't pay to join again
      const act = await q(`SELECT id, password_hash FROM members WHERE lower(email) = $1 AND status = 'Active' AND archived_at IS NULL`, [email]);
      if (act.length) return json({ error: "You're already an active TWA member with this email. Log in to your member account instead.", code: 'active_member', hasPassword: act.some((r) => !!r.password_hash) }, 409);
    }
    item = { name: plan.name, description: plan.note, amount: plan.price };
    meta = { plan: b.plan, mode: clip(b.mode, 20) || 'join', herdyard: !!b.herdyard, herdyardSites: !!b.herdyardSites, paidThrough: plan.billing === 'once' ? 'lifetime' : fiscalYearEnd() };
    ref = 'MEM-' + b.plan; back = '/?join=1';
    if (plan.billing !== 'once' && ['join', 'renew'].includes(meta.mode)) { // yearly memberships renew automatically every July 1
      const mem = (await q('SELECT id FROM members WHERE lower(email) = $1 ORDER BY id LIMIT 1', [email]))[0];
      const live = mem ? (await subRows(`value->>'kind' = 'membership' AND (value->>'memberId')::int = $1`, [mem.id])).filter((s) => LIVE_STATUSES.includes(s.status) && !s.cancelAtPeriodEnd && s.mode === cfg.mode) : [];
      if (live.length) return fail('Your membership is already set to renew automatically each July 1. Manage it from your member dashboard.', 409);
      auto = { kind: 'membership', cents: Math.round(plan.price * 100), name: 'TWA ' + plan.memberType + ' membership · renews every July 1', anchor: nextJulyFirst(), memberId: mem ? mem.id : null };
      meta.autoRenew = true;
    }
    if (b.conxRef) { // WagyuConX options picked during joining are paid in the same checkout
      const r = (await q(`SELECT r.*, e.title, e.payee FROM event_registrations r JOIN events e ON e.key = r.event_key WHERE r.ref = $1 AND lower(r.email) = $2`, [clip(b.conxRef, 40), email]))[0];
      // If that event pays out to a partner's own Stripe, it's a separate payment (shown after the membership is paid).
      if (r && r.payee && r.payment_status !== 'paid' && r.total_cents > 0) meta.conxSeparate = r.ref;
      else if (r && r.payment_status !== 'paid' && r.total_cents > 0) {
        extra = { name: r.title + ' · ' + (r.items || []).filter((i) => i.price > 0).map((i) => i.name).join(', ').slice(0, 200), description: 'Sign-up ' + r.ref, amount: r.total_cents / 100 };
        meta.conxRef = r.ref;
      }
    }
    // Industry Partner offers from the Member Benefits cart, bought or claimed in the same payment. Priced one-time
    // offers are charged here and the money is sent to that partner after payment (lib/payouts.js sendItemTransfers);
    // offers without a one-time price are claimed at $0 so the partner sees who took them up.
    if (Array.isArray(b.offers) && b.offers.length) {
      const ids = [...new Set(b.offers.map((x) => clip(x, 80)))].slice(0, 20);
      const { loadPartnerPrices, PARTNER_PRICES } = await import('../../../../lib/partner-billing.js');
      await loadPartnerPrices();
      const pct = Math.min(100, Math.max(0, Number(PARTNER_PRICES.productPct) || 0));
      const rows = await q(`SELECT o.*, p.company, p.paid_until, p.stripe_account, p.stripe_mode, p.stripe_state FROM offerings o JOIN partners p ON p.id = o.partner_id
                            WHERE o.id = ANY($1) AND o.status = 'approved'`, [ids]);
      const today = new Date().toISOString().slice(0, 10);
      for (const r of rows) {
        if (!r.paid_until || new Date(r.paid_until) < new Date() || (r.expires && r.expires < today)) continue; // no longer offered
        const price = Number(String(r.price || '').replace(/[$,]/g, '')) || 0, paid = price > 0 && (r.price_period || 'once') === 'once';
        if (paid && r.stripe_account && r.stripe_mode === cfg.mode && !(r.stripe_state && r.stripe_state.chargesEnabled)) { // saved status may be stale: ask Stripe
          try { const { refreshAccount } = await import('../../../../lib/payouts.js'); r.stripe_state = await refreshAccount(cfg.secret, r.stripe_account, stripeApi); await q('UPDATE partners SET stripe_state = $2 WHERE id = $1', [r.partner_id, JSON.stringify(r.stripe_state)]); } catch (e) {}
        }
        if (paid && !(r.stripe_account && r.stripe_state && r.stripe_state.chargesEnabled && r.stripe_mode === cfg.mode))
          return fail((r.company || 'This partner') + ' can\'t take payments through TWA yet. Remove “' + r.title + '” from your cart for now, or buy it from them directly.', 409);
        const cents = paid ? Math.round(price * 100) : 0;
        offerItems.push({ offering_id: r.id, partner_id: r.partner_id, partner_name: r.company || '', title: r.title, amount_cents: cents, fee_cents: Math.round(cents * pct / 100) });
        if (paid) offerLines.push({ name: (r.company ? r.company + ' · ' : '') + r.title, description: 'TWA Industry Partner offer', amount: price });
      }
      if (offerItems.length) meta.offers = offerItems.map((x) => x.offering_id);
    }
  } else if (b.kind === 'event') {
    const r = (await q(`SELECT r.*, e.title, e.payee, e.fee_type, e.fee_value FROM event_registrations r JOIN events e ON e.key = r.event_key WHERE r.ref = $1`, [clip(b.ref, 40)]))[0];
    if (!r) return fail('That sign-up wasn\'t found.', 404);
    if (r.payment_status === 'paid') return fail('This sign-up is already paid.');
    if (!r.total_cents) return fail('Nothing to pay for this sign-up.');
    name = r.name; email = r.email; ref = r.ref; meta = { event: r.event_key };
    item = { name: r.title + ' · ' + (r.items || []).map((i) => i.name).join(', ').slice(0, 200), description: 'Sign-up ' + r.ref, amount: r.total_cents / 100 };
    back = '/events.html';
    try { payout = await payoutFor(r, cfg.mode); } catch (e) { return fail(e.message, e.status || 503); }
    if (payout) { appFee = feeCents(r, r.total_cents); meta.payout = payout.label; meta.charge = 'destination'; }
  } else if (b.kind === 'partner') {
    const m = await currentMember();
    if (!m) return fail('Please sign in first.', 401);
    // b.action: 'join' (a new partner company), 'renew' (another year) or 'offering' (pay for one more offering).
    // One member can have several partner companies: b.partnerId picks which one, b.company names a new one.
    const action = ['join', 'renew', 'offering'].includes(b.action) ? b.action : 'renew';
    let pt;
    // 'join' with partnerId activates a company the member already added (free to add; paid when its first offer is made).
    if (action === 'join' && b.partnerId) { pt = await memberPartner(m.id, b.partnerId); if (!pt || pt.id !== b.partnerId) return fail('That company wasn\'t found.', 404); if (pt.paid_until && new Date(pt.paid_until) > new Date()) return fail((pt.company || 'This company') + ' is already active.'); }
    else if (action === 'join') pt = await newPartnerCompany(m, clip(b.company, 200));
    else { pt = await memberPartner(m.id, b.partnerId); if (!pt) return fail('Become an Industry Partner first.', 404); }
    if (action === 'offering' && !(pt.paid_until && new Date(pt.paid_until) > new Date())) return fail('Renew this partnership before adding offerings.');
    const { poolFor } = await import('../../../../lib/partner-billing.js');
    const qt = quote(pt, action === 'join' && pt.paid_until ? 'renew' : action, await poolFor(pt));
    name = m.name || m.company || ''; email = m.email || ''; meta = { memberId: m.id, partnerId: pt.id, action, discount: qt.discount || null, fullCents: qt.full }; ref = 'PARTNER-' + m.id;
    if (qt.cents === 0) { // complimentary: nothing to charge
      await recordPartnerCharge({ partnerId: pt.id, memberId: m.id, action, cents: 0, desc: qt.name + ' · ' + (pt.company || '') + ' (complimentary)', name, email, meta: { discount: qt.discount } });
      return json({ done: true, partnerId: pt.id, partner: (await loadPartners('id = $1', [pt.id]))[0] || null });
    }
    item = { name: qt.name + (pt.company ? ' · ' + pt.company : '') + (qt.discount ? ' (' + qt.discount + ')' : ''), description: pt.company || m.company || '', amount: qt.cents / 100 };
    // Starting (or restarting) a partnership: it renews automatically every year from today. Early renewals and extra offerings are one-time.
    if (action !== 'offering' && !(pt.paid_until && new Date(pt.paid_until) > new Date()) && cfg) {
      const live = (await subRows(`value->>'kind' = 'partner' AND (value->>'memberId')::int = $1`, [m.id])).filter((s) => LIVE_STATUSES.includes(s.status) && s.mode === cfg.mode);
      if (!live.length) { auto = { kind: 'partner', cents: qt.cents, name: 'TWA Industry Partner' + (pt.company ? ' · ' + pt.company : '') + ' · renews yearly', memberId: m.id, partnerId: pt.id }; meta.autoRenew = true; }
    }
    back = '/member-dashboard.html#industry-partner';
    if (!cfg) return noCards();
  } else return fail('Unknown payment.');

  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, account, app_fee_cents) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [b.kind, ref, item.name + (extra ? ' + ' + extra.name : '') + (offerItems.length ? ' + ' + offerItems.length + ' partner offer' + (offerItems.length === 1 ? '' : 's') : ''), name, email,
     Math.round((item.amount + (extra ? extra.amount : 0) + offerLines.reduce((t, l) => t + l.amount, 0)) * 100), cfg.mode, JSON.stringify(meta), payout ? payout.account : null, payout ? appFee : null]))[0];
  for (const it of offerItems) await q(`INSERT INTO payment_items (payment_id, offering_id, partner_id, partner_name, title, amount_cents, fee_cents) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [pay.id, it.offering_id, it.partner_id, it.partner_name, it.title, it.amount_cents, it.fee_cents]);
  const params = {
    mode: 'payment', client_reference_id: String(pay.id), customer_email: email || undefined,
    success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: site + back + (back.includes('?') ? '&' : '?') + 'payment=cancelled',
    line_items: Object.assign({}, [item].concat(extra ? [extra] : [], offerLines).map((it) => ({ quantity: 1, price_data: { currency: 'usd', unit_amount: Math.round(it.amount * 100), product_data: { name: it.name.slice(0, 250), description: it.description ? it.description.slice(0, 250) : undefined } } }))),
    metadata: { payment_id: String(pay.id), kind: b.kind, ref },
    payment_intent_data: { metadata: { payment_id: String(pay.id), kind: b.kind, ref }, description: (payout ? payout.label + ' · via Texas Wagyu Association · ' : 'Texas Wagyu Association · ') + item.name.slice(0, 160) },
  };
  if (auto) { // Stripe Subscription: this payment now, then the same price automatically each year
    const md = { payment_id: String(pay.id), kind: auto.kind, member_id: auto.memberId ? String(auto.memberId) : '', partner_id: auto.partnerId || '', plan: b.plan || '' };
    params.mode = 'subscription';
    delete params.payment_intent_data;
    const rec = { quantity: 1, price_data: { currency: 'usd', unit_amount: auto.cents, recurring: { interval: 'year' }, product_data: { name: auto.name.slice(0, 250) } } };
    const lines = Object.values(params.line_items);
    if (auto.anchor) lines.push(rec); // membership: this fiscal year now (one-time), then every July 1
    else lines[0] = rec; // partner: the yearly price now and every year after
    params.line_items = Object.assign({}, lines);
    params.subscription_data = Object.assign({ metadata: md, description: 'Texas Wagyu Association · ' + auto.name.slice(0, 200) }, auto.anchor ? { billing_cycle_anchor: auto.anchor, proration_behavior: 'none' } : {});
    const cust = await customerFor(cfg, auto.memberId);
    if (cust) { params.customer = cust; delete params.customer_email; }
  }
  // Event paid out to a partner: TWA takes the payment and Stripe forwards it to the partner's account in the same
  // charge (a destination charge), keeping TWA's share as the application fee.
  if (payout) { params.payment_intent_data.transfer_data = { destination: payout.account }; if (appFee > 0) params.payment_intent_data.application_fee_amount = appFee; }
  let s;
  try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params); }
  catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
  await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
  return json({ url: s.url, partnerId: meta && meta.partnerId ? meta.partnerId : undefined });
});
