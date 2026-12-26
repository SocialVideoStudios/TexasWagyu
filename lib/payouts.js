// Who an event's payments go to, and TWA's share. Payout targets:
//   ''            -> TWA (normal checkout)
//   'payee:<id>'  -> an organization TWA connected (e.g. the Australian Wagyu Association)
//   'partner:<id>'-> an Industry Partner who connected Stripe in their member dashboard
// TWA takes the payment and Stripe forwards it to that account in the same charge (a destination charge); TWA keeps its share as the application fee.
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
  if (r && r.stripe_account && !(r.stripe_state && r.stripe_state.chargesEnabled)) { // saved status may be stale: ask Stripe
    try { const { stripeConfig: sc } = await import('./stripe.js'); const cfg = await sc(); if (cfg) { r.stripe_state = await refreshAccount(cfg.secret, r.stripe_account, (await import('./stripe.js')).stripeApi);
      await q(m[1] === 'payee' ? 'UPDATE payees SET stripe_state = $2 WHERE id = $1' : 'UPDATE partners SET stripe_state = $2 WHERE id = $1', [m[1] === 'payee' ? Number(m[2]) : m[2], JSON.stringify(r.stripe_state)]); } } catch (e) {}
  }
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

/* Connected accounts (partners, partner associations, payout accounts) are created Express-style through
   controller properties: Stripe-hosted onboarding, the light Express dashboard, and TWA's platform handles fees and
   losses. That lets TWA take one payment and send each partner their share with Transfers (membership splits,
   partner products in a combined checkout, event payouts). Standard accounts can only take direct charges, so
   accounts created that way earlier are reported as `legacy` and need reconnecting. */
export function accountParams({ country, email, name, url, metadata }) {
  return { country: country || 'US', email: email || undefined, business_profile: { name: name || undefined, url: url || undefined }, metadata: metadata || {},
    // Stripe-managed risk (2026-12-23): the partner is the seller (direct charges), pays its own Stripe fees, and Stripe, not TWA,
    // carries any losses. TWA's board chose not to be responsible for partners' losses.
    controller: { stripe_dashboard: { type: 'express' }, fees: { payer: 'account' }, losses: { payments: 'stripe' }, requirement_collection: 'stripe' },
    capabilities: { transfers: { requested: true }, card_payments: { requested: true } } };
}
// What TWA needs from a connected account. `chargesEnabled` keeps its old name but now means "ready to receive
// money from TWA": details done, transfers active, and not an old Standard account.
export function accountState(a) {
  // Older accounts (Standard, or created with TWA responsible for losses) can't be used any more: the partner reconnects.
  const platformLoss = !!(a.controller && a.controller.losses && a.controller.losses.payments === 'application');
  const legacy = a.type === 'standard' || platformLoss, transfers = !!(a.capabilities && a.capabilities.transfers === 'active');
  const cards = !!(a.capabilities && a.capabilities.card_payments === 'active') && !!a.charges_enabled;
  return { chargesEnabled: !legacy && cards && !!a.details_submitted, transfersEnabled: transfers, legacy, payoutsEnabled: !!a.payouts_enabled, detailsSubmitted: !!a.details_submitted,
    name: (a.business_profile && a.business_profile.name) || (a.settings && a.settings.dashboard && a.settings.dashboard.display_name) || a.email || '',
    due: ((a.requirements && a.requirements.currently_due) || []).length, country: a.country || '', type: a.type || '' };
}
export async function refreshAccount(secret, account, stripeApi) {
  const a = await stripeApi(secret, 'GET', 'accounts/' + encodeURIComponent(account));
  return accountState(a);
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
  if (p.meta && p.meta.noSplit) return null; // joint package: the partner was paid directly in its own checkout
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

// ---- Partner offers bought in a combined checkout (membership + Member Benefits cart). After TWA's payment
// succeeds, each priced item's money (less TWA's fee, currently 0%) is sent to the partner as a Transfer tied to
// that charge. Free/claimed items have amount 0 and nothing is sent. Failures are kept on the item for a retry.
async function chargeOf(cfg, p) {
  if (!p.stripe_payment_intent) throw new Error('The Stripe payment isn\'t linked yet.');
  const pi = await stripeApi(cfg.secret, 'GET', 'payment_intents/' + encodeURIComponent(p.stripe_payment_intent));
  const charge = typeof pi.latest_charge === 'string' ? pi.latest_charge : pi.latest_charge && pi.latest_charge.id;
  if (!charge) throw new Error('Stripe hasn\'t finished the charge yet.');
  return charge;
}
export async function sendItemTransfers(paymentId) {
  const p = (await q('SELECT * FROM payments WHERE id = $1', [paymentId]))[0];
  if (!p || p.status !== 'paid') return [];
  const items = await q(`SELECT * FROM payment_items WHERE payment_id = $1 AND amount_cents > 0 AND transfer_id IS NULL ORDER BY id`, [p.id]);
  if (!items.length) return [];
  const cfg = await stripeConfig(); if (!cfg) return [];
  const out = [];
  let charge = null;
  for (const it of items) {
    const fail = async (msg) => { await q('UPDATE payment_items SET transfer_error = $2, updated_at = now() WHERE id = $1', [it.id, String(msg).slice(0, 300)]); out.push({ id: it.id, error: msg }); };
    let target;
    try { target = await payoutFor({ payee: 'partner:' + it.partner_id }, cfg.mode); } catch (e) { await fail(e.message); continue; }
    if (!target) { await fail('Partner not found.'); continue; }
    const amount = Math.max(0, it.amount_cents - it.fee_cents);
    if (!amount) continue;
    try {
      if (!charge) charge = await chargeOf(cfg, p);
      const t = await stripeApi(cfg.secret, 'POST', 'transfers', { amount, currency: 'usd', destination: target.account, source_transaction: charge,
        description: (it.title || 'Partner offer') + ' · ' + (p.name || p.email || ''), transfer_group: 'payment_' + p.id, metadata: { payment_id: String(p.id), item_id: String(it.id), offering_id: it.offering_id || '' } });
      await q('UPDATE payment_items SET transfer_id = $2, transfer_error = NULL, updated_at = now() WHERE id = $1', [it.id, t.id]);
      out.push({ id: it.id, transfer: t.id, amount, to: target.label });
    } catch (e) { await fail('Stripe: ' + e.message); }
  }
  return out;
}
// A fully refunded payment takes each partner's money back too.
export async function reverseItemTransfers(paymentIntent) {
  const items = await q(`SELECT i.* FROM payment_items i JOIN payments p ON p.id = i.payment_id WHERE p.stripe_payment_intent = $1 AND i.transfer_id IS NOT NULL AND i.transfer_id <> 'direct' AND NOT i.transfer_reversed`, [paymentIntent]);
  if (!items.length) return null;
  const cfg = await stripeConfig(); if (!cfg) return null;
  for (const it of items) {
    try { await stripeApi(cfg.secret, 'POST', 'transfers/' + encodeURIComponent(it.transfer_id) + '/reversals', { metadata: { payment_id: String(it.payment_id), item_id: String(it.id) } }); await q('UPDATE payment_items SET transfer_reversed = TRUE, updated_at = now() WHERE id = $1', [it.id]); }
    catch (e) { await q('UPDATE payment_items SET transfer_error = $2, updated_at = now() WHERE id = $1', [it.id, ('Refund: couldn\'t take back the partner\'s money: ' + e.message).slice(0, 300)]); }
  }
  return true;
}
