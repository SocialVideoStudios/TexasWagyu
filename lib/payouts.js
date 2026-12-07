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
  const m = /^(payee|partner):(\d+)$/.exec(ev.payee || '');
  if (!m) return null;
  const r = (await q(m[1] === 'payee' ? 'SELECT name AS label, stripe_account, stripe_mode, stripe_state FROM payees WHERE id = $1' : 'SELECT company AS label, stripe_account, stripe_mode, stripe_state FROM partners WHERE id = $1', [Number(m[2])]))[0];
  if (!r || !r.stripe_account || !(r.stripe_state && r.stripe_state.chargesEnabled)) throw Object.assign(new Error('Payments for this event aren\'t ready yet. Please try again later or contact TWA.'), { status: 503 });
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
