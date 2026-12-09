// Who an event's payments go to, and TWA's share. Payout targets:
//   ''            -> TWA (normal checkout)
//   'payee:<id>'  -> an organization TWA connected (e.g. the Australian Wagyu Association)
//   'partner:<id>'-> an Industry Partner who connected Stripe in their member dashboard
// The payment is made on that account's own Stripe (a direct charge) and TWA keeps its share as an application fee.
import { q } from './db.js';

export const COUNTRIES = { US: 'United States', AU: 'Australia', NZ: 'New Zealand', CA: 'Canada', GB: 'United Kingdom' };

export async function payoutOptions() {
  const payees = await q(`SELECT id, name, stripe_account, stripe_mode, stripe_state FROM payees ORDER BY lower(name)`);
  const partners = await q(`SELECT id, company, stripe_account, stripe_mode, stripe_state FROM partners WHERE stripe_account IS NOT NULL AND stripe_account <> '' ORDER BY lower(company)`);
  const ready = (r) => !!(r.stripe_account && r.stripe_state && r.stripe_state.chargesEnabled);
  return [{ value: '', label: 'Texas Wagyu Association (TWA keeps it all)', ready: true }]
    .concat(payees.map((r) => ({ value: 'payee:' + r.id, label: r.name, ready: ready(r), mode: r.stripe_mode, group: 'Payout accounts' })))
    .concat(partners.map((r) => ({ value: 'partner:' + r.id, label: r.company || 'Industry Partner', ready: ready(r), mode: r.stripe_mode, group: 'Industry Partners' })));
}

// The Stripe account an event pays out to, or null for TWA. Throws if it's set but can't take payments.
export async function payoutFor(ev, mode) {
  const m = /^(payee):(\d+)$/.exec(ev.payee || "") || /^(partner):([A-Za-z0-9_-]{1,80})$/.exec(ev.payee || "");
  if (!m) return null;
  const r = (await q(m[1] === 'payee' ? 'SELECT name AS label, stripe_account, stripe_mode, stripe_state FROM payees WHERE id = $1' : 'SELECT company AS label, stripe_account, stripe_mode, stripe_state FROM partners WHERE id = $1', [m[1] === 'payee' ? Number(m[2]) : m[2]]))[0];
  if (!r || !r.stripe_account || !(r.stripe_state && r.stripe_state.chargesEnabled)) throw Object.assign(new Error((r ? r.label : 'This payment account') + ' hasn\'t finished connecting Stripe yet. Please try again later or contact TWA.'), { status: 503 });
  if (r.stripe_mode && mode && r.stripe_mode !== mode) throw Object.assign(new Error('This event\'s payment account was connected in ' + r.stripe_mode + ' mode. TWA needs to reconnect it.'), { status: 503 });
  return { account: r.stripe_account, label: r.label };
}

// TWA's share of an order, in cents (never more than the order).
export function feeCents(ev, totalCents) {
  const v = Math.max(0, Number(ev.fee_value) || 0);
  const fee = ev.fee_type === 'flat' ? Math.round(v * 100) : Math.round(totalCents * Math.min(v, 100) / 100);
  return Math.max(0, Math.min(totalCents, fee));
}

export async function refreshAccount(secret, account, stripeApi) {
  const a = await stripeApi(secret, 'GET', 'accounts/' + encodeURIComponent(account));
  return { chargesEnabled: !!a.charges_enabled, payoutsEnabled: !!a.payouts_enabled, detailsSubmitted: !!a.details_submitted, name: (a.business_profile && a.business_profile.name) || (a.settings && a.settings.dashboard && a.settings.dashboard.display_name) || '', country: a.country || '', due: ((a.requirements && a.requirements.currently_due) || []).length };
}

// ---- Membership splits: part of each membership payment (e.g. AuWA's share of Preferred Plus) is sent from TWA's
// Stripe payment to the partner's connected Stripe account as a Transfer tied to that charge.
// Setting 'membership_splits' = { [planKey]: { payee: 'payee:<id>' | 'partner:<id>', amount: dollars } }.
import { getSetting, putSetting, stripeConfig, stripeApi } from './stripe.js';
export async function getSplits() { return (await getSetting('membership_splits')) || {}; }
export async function putSplits(v, adminId) { await putSetting('membership_splits', v, adminId); }

export async function sendMembershipSplit(paymentId) {
  const p = (await q('SELECT * FROM payments WHERE id = $1', [paymentId]))[0];
  if (!p || p.kind !== 'membership' || p.status !== 'paid' || p.transfer_id || p.account) return null;
  // Joint packages (Admin → Pricing) send the partner association its share; otherwise any older split under
  // Settings → Payout accounts → Membership splits.
  const { membershipPlans } = await import('./pricing.js');
  const pl = (await membershipPlans())[p.meta && p.meta.plan];
  let split = pl && pl.kind === 'package' && pl.partnerId && pl.share > 0 ? { payee: 'partner:' + pl.partnerId, amount: pl.share } : null;
  if (!split && pl && pl.kind === 'package' && pl.legacyPayee && pl.share > 0) split = { payee: pl.legacyPayee, amount: pl.share };
  if (!split) split = (await getSplits())[p.meta && p.meta.plan];
  if (!split || !split.payee || !(Number(split.amount) > 0)) return null;
  const cfg = await stripeConfig();
  if (!cfg) return null;
  const fail = async (msg) => { await q('UPDATE payments SET transfer_error = $2, updated_at = now() WHERE id = $1', [p.id, String(msg).slice(0, 300)]); return { error: msg }; };
  let target;
  try { target = await payoutFor({ payee: split.payee }, cfg.mode); } catch (e) { return fail(e.message); }
  if (!target) return null;
  const amount = Math.min(Math.round(Number(split.amount) * 100), p.amount_cents);
  try {
    if (!p.stripe_payment_intent) return fail('The Stripe payment isn\'t linked yet.');
    const pi = await stripeApi(cfg.secret, 'GET', 'payment_intents/' + encodeURIComponent(p.stripe_payment_intent));
    const charge = typeof pi.latest_charge === 'string' ? pi.latest_charge : pi.latest_charge && pi.latest_charge.id;
    if (!charge) return fail('Stripe hasn\'t finished the charge yet.');
    const t = await stripeApi(cfg.secret, 'POST', 'transfers', { amount, currency: 'usd', destination: target.account, source_transaction: charge,
      description: (p.description || 'Membership') + ' · ' + (p.name || p.email || ''), transfer_group: 'payment_' + p.id, metadata: { payment_id: String(p.id), plan: p.meta.plan } });
    await q('UPDATE payments SET transfer_id = $2, transfer_cents = $3, transfer_to = $4, transfer_error = NULL, updated_at = now() WHERE id = $1', [p.id, t.id, amount, target.label]);
    return { id: t.id, amount, to: target.label };
  } catch (e) { return fail('Stripe: ' + e.message); }
}
// A refunded membership takes the partner's share back too.
export async function reverseMembershipSplit(paymentIntent) {
  const p = (await q(`SELECT * FROM payments WHERE stripe_payment_intent = $1 AND transfer_id IS NOT NULL AND NOT transfer_reversed`, [paymentIntent]))[0];
  if (!p) return null;
  const cfg = await stripeConfig(); if (!cfg) return null;
  try { await stripeApi(cfg.secret, 'POST', 'transfers/' + encodeURIComponent(p.transfer_id) + '/reversals', { metadata: { payment_id: String(p.id) } }); await q('UPDATE payments SET transfer_reversed = TRUE, updated_at = now() WHERE id = $1', [p.id]); }
  catch (e) { await q('UPDATE payments SET transfer_error = $2 WHERE id = $1', [p.id, ('Refund: couldn\'t take back the partner\'s share: ' + e.message).slice(0, 300)]); }
  return true;
}
