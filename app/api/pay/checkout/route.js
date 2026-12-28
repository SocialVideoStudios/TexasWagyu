import { loadPartnerPrices } from '../../../../lib/partner-billing.js';
import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentMember } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { blocked, failed } from '../../../../lib/throttle.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { membershipPlans } from '../../../../lib/pricing.js';
import { fiscalYearEnd } from '../../../../lib/fiscal.js';
import { quote, recordPartnerCharge, memberPartner, newPartnerCompany } from '../../../../lib/partner-billing.js';
import { loadPartners } from '../../../../lib/partners.js';
import { payoutFor, feeCents } from '../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';

const clip = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);

// Starts a Stripe Checkout payment. Prices always come from the server. Body:
//  { kind: 'membership', plan, name, email, mode?, herdyard? } | { kind: 'event', ref } | { kind: 'partner' }
// Step 1 of a joint package: the partner association's share as a direct charge on its own Stripe account.
async function jointPartnerStep(cfg, plan, b, name, email, req) {
  const r = (await q('SELECT id, company, stripe_account, stripe_mode, stripe_state FROM partners WHERE id = $1', [plan.partnerId]))[0];
  let st = (r && r.stripe_state) || {};
  if (r && r.stripe_account && r.stripe_mode === cfg.mode && !st.chargesEnabled) {
    try { const { refreshAccount } = await import('../../../../lib/payouts.js'); st = await refreshAccount(cfg.secret, r.stripe_account, stripeApi); await q('UPDATE partners SET stripe_state = $2 WHERE id = $1', [r.id, JSON.stringify(st)]); } catch (e) {}
  }
  if (!(r && r.stripe_account && r.stripe_mode === cfg.mode && st.chargesEnabled))
    return fail(plan.name + ' can\'t be bought online right now, because ' + (plan.partnerName || 'the partner association') + ' hasn\'t finished connecting its Stripe account. Choose Preferred, or contact the TWA office.', 409);
  const { getApplication, patchApplication } = await import('../../../../lib/awa.js');
  const app = await getApplication(b.awaApp);
  if (!app || app.plan !== b.plan || app.status === 'complete') return json({ error: 'Please complete the Australian Wagyu Association application first.', code: 'awa_app' }, 400);
  const clip = (s, n) => String(s || '').trim().slice(0, n);
  const cents = Math.round(plan.share * 100);
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, account)
      VALUES ('joint', $1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    ['JOINT-' + b.plan, plan.partnerName + ' membership · part of ' + plan.name, name, email, cents, cfg.mode,
      JSON.stringify({ plan: b.plan, awaApp: app.id, mode: clip(b.mode, 20) || 'join', package: plan.memberType, payout: plan.partnerName, direct: true, step: 1,
        herdyard: !!b.herdyard, herdyardSites: !!b.herdyardSites, offers: Array.isArray(b.offers) ? b.offers.slice(0, 30) : [], twaAmount: Math.round((plan.price - plan.share) * 100) / 100 }), r.stripe_account]))[0];
  const h = await headers();
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  const params = {
    mode: 'payment', client_reference_id: String(pay.id), customer_email: email,
    success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}', cancel_url: site + '/?join=1',
    line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: cents, product_data: { name: (plan.partnerName + ' membership').slice(0, 250), description: ('Part of ' + plan.name + ' (TWA + ' + plan.partnerName + '), through ' + fiscalYearEnd()).slice(0, 250) } } } },
    metadata: { payment_id: String(pay.id), kind: 'joint', plan: b.plan },
    payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'joint', plan: b.plan }, description: plan.partnerName + ' membership · ' + plan.name + ' with TWA' },
  };
  let s;
  try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params, r.stripe_account); }
  catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
  await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
  await patchApplication(app.id, { jointPaymentId: pay.id, checkoutEmail: email });
  return json({ url: s.url, joint: { step: 1, partner: plan.partnerName, amount: plan.share, twaAmount: Math.round((plan.price - plan.share) * 100) / 100 } });
}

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
    // Joint package (e.g. Preferred Plus = TWA + AWA), sold as two payments: first the partner association's share,
    // paid straight to its own Stripe account (it's the seller of its membership), then TWA's part. TWA's part is only
    // offered once the partner's share is paid for this fiscal year, so nobody gets TWA at the joint price alone.
    if (plan.kind === 'package' && plan.partnerId && plan.share > 0) {
      if (!cfg) return noCards();
      const fyStart = new Date((Number(fiscalYearEnd().slice(0, 4)) - 1) + '-07-01T00:00:00-05:00');
      const jp = (await q(`SELECT id FROM payments WHERE kind = 'joint' AND status = 'paid' AND lower(email) = $1 AND meta->>'plan' = $2 AND paid_at >= $3 ORDER BY id DESC LIMIT 1`, [email, b.plan, fyStart]))[0];
      if (!jp) return jointPartnerStep(cfg, plan, b, name, email, req);
      item = { name: 'TWA part of ' + plan.name, description: plan.note + ' · ' + plan.partnerName + ' share already paid', amount: Math.round((plan.price - plan.share) * 100) / 100 };
      meta.jointPaid = jp.id; meta.noSplit = true; meta.package = plan.memberType;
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
        // Priced offers are paid to the partner directly in their own checkout after this one (the partner is the seller,
        // so TWA isn't responsible for their refunds or disputes). See /api/pay/offer.
        if (paid) { (meta.partnerBuys = meta.partnerBuys || []).push(r.id); continue; }
        const cents = 0;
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
  // Event paid out to a partner: TWA takes the payment and Stripe forwards it to the partner's account in the same
  // charge (a destination charge), keeping TWA's share as the application fee.
  if (payout) { params.payment_intent_data.transfer_data = { destination: payout.account }; if (appFee > 0) params.payment_intent_data.application_fee_amount = appFee; }
  let s;
  try { s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', params); }
  catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
  await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
  return json({ url: s.url, partnerId: meta && meta.partnerId ? meta.partnerId : undefined });
});
