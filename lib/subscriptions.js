// Auto-renewal through Stripe Subscriptions.
//  • Yearly memberships: the first payment covers this fiscal year (through June 30); the subscription then bills the
//    plan price every July 1 (billing_cycle_anchor), so every member renews on the same day.
//  • Industry Partner fees: billed yearly from the day the partnership starts (its paid_until date).
// Subscriptions are recorded in settings rows "sub:<subscription id>" (the live database user can't add tables):
//   { kind: 'membership'|'partner', memberId, partnerId?, email, plan?, status, cancelAtPeriodEnd, periodEnd, itemId, product, customer, mode }
// Members turn auto-renew off (or change their card) in Stripe's customer portal: /api/member/billing.
import { q } from './db.js';
import { stripeApi, getSetting, putSetting } from './stripe.js';
import { fiscalYearEnd, fiscalEndLabel } from './fiscal.js';

export const LIVE_STATUSES = ['active', 'past_due', 'trialing'];

// Unix time of the next July 1 at midnight Texas time (the renewal day for every yearly membership).
export function nextJulyFirst(now = new Date()) {
  const end = fiscalYearEnd(now); // YYYY-06-30
  const y = Number(end.slice(0, 4));
  return Math.floor(new Date(y + '-07-01T00:00:00-05:00').getTime() / 1000);
}

export async function subRows(where, params) {
  return (await q(`SELECT key, value FROM settings WHERE key LIKE 'sub:%' AND ${where}`, params)).map((r) => Object.assign({ id: r.key.slice(4) }, r.value));
}
export async function getSub(id) { const v = await getSetting('sub:' + id); return v ? Object.assign({ id }, v) : null; }

// Fetches a subscription from Stripe and saves what the site needs. `extra` adds kind / member details the first time.
export async function syncSubscription(cfg, subId, extra) {
  if (!subId) return null;
  const s = await stripeApi(cfg.secret, 'GET', 'subscriptions/' + encodeURIComponent(subId));
  const old = (await getSetting('sub:' + subId)) || {};
  const md = s.metadata || {}, item = s.items && s.items.data && s.items.data[0];
  const v = Object.assign({}, old, extra || {}, {
    kind: old.kind || (extra && extra.kind) || md.kind || 'membership',
    memberId: old.memberId || (extra && extra.memberId) || (md.member_id ? Number(md.member_id) : null),
    partnerId: old.partnerId || (extra && extra.partnerId) || md.partner_id || null,
    plan: old.plan || (extra && extra.plan) || md.plan || null,
    status: s.status, cancelAtPeriodEnd: !!s.cancel_at_period_end, periodEnd: s.current_period_end || null,
    itemId: item ? item.id : old.itemId || null, product: item && item.price ? (typeof item.price.product === 'string' ? item.price.product : item.price.product && item.price.product.id) : old.product || null,
    amount: item && item.price ? item.price.unit_amount : old.amount || null,
    customer: typeof s.customer === 'string' ? s.customer : s.customer && s.customer.id, mode: cfg.mode, updatedAt: new Date().toISOString(),
  });
  await putSetting('sub:' + subId, v);
  if (v.customer && v.memberId) await putSetting('cust:' + cfg.mode + ':' + v.memberId, { id: v.customer });
  return Object.assign({ id: subId }, v);
}

// The Stripe customer already used by this member (so all their subscriptions show in one portal).
export async function customerFor(cfg, memberId) {
  if (!memberId) return null;
  const v = await getSetting('cust:' + cfg.mode + ':' + memberId);
  return v && v.id ? v.id : null;
}

// A Checkout session in subscription mode has no payment_intent of its own: it's on the first invoice.
export async function intentForSession(cfg, s) {
  if (typeof s.payment_intent === 'string') return s.payment_intent;
  if (s.payment_intent && s.payment_intent.id) return s.payment_intent.id;
  const inv = typeof s.invoice === 'string' ? s.invoice : s.invoice && s.invoice.id;
  if (!inv) return null;
  try { const i = await stripeApi(cfg.secret, 'GET', 'invoices/' + encodeURIComponent(inv)); return typeof i.payment_intent === 'string' ? i.payment_intent : i.payment_intent && i.payment_intent.id || null; }
  catch (e) { return null; }
}

// After a Checkout session that started a subscription is paid: remember the subscription.
export async function rememberSessionSubscription(cfg, s, payment) {
  const subId = typeof s.subscription === 'string' ? s.subscription : s.subscription && s.subscription.id;
  if (!subId || !payment) return null;
  const m = payment.meta || {};
  let memberId = m.memberId || null;
  if (!memberId && payment.email) { const r = (await q('SELECT id FROM members WHERE lower(email) = lower($1) ORDER BY id LIMIT 1', [payment.email]))[0]; memberId = r ? r.id : null; }
  return syncSubscription(cfg, subId, { kind: payment.kind === 'partner' ? 'partner' : 'membership', memberId, partnerId: m.partnerId || null, plan: m.plan || null, email: (payment.email || '').toLowerCase() });
}

// invoice.paid: a renewal charge went through. The first invoice is handled by the Checkout session instead.
export async function onInvoicePaid(cfg, invoiceId) {
  const inv = await stripeApi(cfg.secret, 'GET', 'invoices/' + encodeURIComponent(invoiceId));
  const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription && inv.subscription.id;
  if (!subId || inv.billing_reason === 'subscription_create' || !(inv.amount_paid > 0)) { if (subId) await syncSubscription(cfg, subId); return null; }
  const dup = (await q(`SELECT id FROM payments WHERE meta->>'invoice' = $1`, [inv.id]))[0];
  if (dup) return null;
  const sub = await syncSubscription(cfg, subId);
  const intent = typeof inv.payment_intent === 'string' ? inv.payment_intent : inv.payment_intent && inv.payment_intent.id;
  const member = sub.memberId ? (await q('SELECT id, name, email FROM members WHERE id = $1', [sub.memberId]))[0] : null;
  const email = (member && member.email) || sub.email || inv.customer_email || '';
  if (sub.kind === 'partner') {
    const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at, stripe_payment_intent)
        VALUES ('partner', $1, $2, $3, $4, $5, $6, $7, 'paid', now(), $8) RETURNING id`,
      ['PARTNER-' + (sub.memberId || ''), 'TWA Industry Partner renewal (auto-renew)', member ? member.name : '', email, inv.amount_paid, cfg.mode,
        JSON.stringify({ memberId: sub.memberId, partnerId: sub.partnerId, action: 'renew', subscription: subId, invoice: inv.id, autoRenew: true }), intent]))[0];
    if (sub.partnerId) { const { applyPartnerCharge } = await import('./partner-billing.js'); await applyPartnerCharge(sub.partnerId, 'renew'); }
    return pay.id;
  }
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at, stripe_payment_intent)
      VALUES ('membership', $1, $2, $3, $4, $5, $6, $7, 'paid', now(), $8) RETURNING id`,
    ['MEM-' + (sub.plan || 'renewal'), 'TWA membership renewal (auto-renew) · through ' + fiscalEndLabel(), member ? member.name : '', email, inv.amount_paid, cfg.mode,
      JSON.stringify({ plan: sub.plan, mode: 'renew', subscription: subId, invoice: inv.id, autoRenew: true, paidThrough: fiscalYearEnd() }), intent]))[0];
  if (sub.memberId) await q(`UPDATE members SET status = 'Active', updated_at = now() WHERE id = $1`, [sub.memberId]);
  else if (email) await q(`UPDATE members SET status = 'Active', updated_at = now() WHERE lower(email) = lower($1)`, [email]);
  try { const { sendMembershipSplit } = await import('./payouts.js'); await sendMembershipSplit(pay.id); } catch (e) { console.error('[renewal split]', e.message); }
  return pay.id;
}

// customer.subscription.updated / .deleted
export async function onSubscriptionChange(cfg, sub) {
  const old = await getSub(sub.id);
  const v = await syncSubscription(cfg, sub.id).catch(() => null) || Object.assign({}, old || {}, { status: sub.status });
  if (sub.status === 'canceled' && v && v.kind === 'membership') {
    // Ended (turned off, or payments kept failing). If they haven't paid for the current fiscal year, they've lapsed.
    const start = (Number(fiscalYearEnd().slice(0, 4)) - 1) + '-07-01';
    const since = new Date(start + 'T00:00:00-05:00');
    const where = v.memberId ? 'm.id = $1' : 'lower(m.email) = lower($1)';
    await q(`UPDATE members m SET status = 'Expired', updated_at = now() WHERE ${where} AND m.status = 'Active' AND coalesce(m.membership, '') !~* '(lifetime|honorary)'
             AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.kind = 'membership' AND p.status = 'paid' AND lower(p.email) = lower(m.email) AND p.paid_at >= $2)`,
      [v.memberId || v.email || '', since]);
  }
  return v;
}

// When a partner buys another offering, next year's renewal goes up to match (no charge now).
export async function updatePartnerRenewal(cfg, memberId) {
  const rows = (await subRows(`value->>'kind' = 'partner' AND (value->>'memberId')::int = $1`, [memberId])).filter((s) => LIVE_STATUSES.includes(s.status) && s.mode === cfg.mode);
  if (!rows.length) return;
  const { memberPartner, poolFor, quote, loadPartnerPrices } = await import('./partner-billing.js');
  await loadPartnerPrices();
  const pt = await memberPartner(memberId);
  if (!pt) return;
  const cents = quote(pt, 'renew', await poolFor(pt)).cents;
  for (const s of rows) {
    if (!s.itemId || !s.product || s.amount === cents) continue;
    try {
      await stripeApi(cfg.secret, 'POST', 'subscription_items/' + encodeURIComponent(s.itemId), { price_data: { currency: 'usd', product: s.product, unit_amount: cents, recurring: { interval: 'year' } }, proration_behavior: 'none' });
      await syncSubscription(cfg, s.id);
    } catch (e) { console.error('[partner renewal price]', e.message); }
  }
}

// Members with a live membership subscription are renewed by Stripe on July 1, so the rollover leaves them alone.
export async function autoRenewingEmails() {
  const rows = await subRows(`value->>'kind' = 'membership'`, []);
  return rows.filter((s) => LIVE_STATUSES.includes(s.status) && !s.cancelAtPeriodEnd).map((s) => (s.email || '').toLowerCase()).filter(Boolean);
}
export async function autoRenewingMemberIds() {
  const rows = await subRows(`value->>'kind' = 'membership'`, []);
  return rows.filter((s) => LIVE_STATUSES.includes(s.status) && !s.cancelAtPeriodEnd && s.memberId).map((s) => Number(s.memberId));
}
