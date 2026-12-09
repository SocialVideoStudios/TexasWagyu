import { randomBytes } from 'node:crypto';
import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { COUNTRIES, refreshAccount, payoutOptions, getSplits, putSplits } from '../../../../lib/payouts.js';
import { membershipPlans } from '../../../../lib/pricing.js';
export const dynamic = 'force-dynamic';
async function site() { const h = await headers(); return (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host')); }
function out(r, base) {
  const st = r.stripe_state || {};
  return { id: r.id, name: r.name, email: r.email, country: r.country, countryName: COUNTRIES[r.country] || r.country,
    connected: !!r.stripe_account && !!st.chargesEnabled, started: !!r.stripe_account, mode: r.stripe_mode, payoutsEnabled: !!st.payoutsEnabled, due: st.due || 0,
    stripeName: st.name || '', link: base + '/api/payees/connect?t=' + r.connect_token, connectedAt: r.connected_at };
}
// Staff: payout accounts (refreshed from Stripe) and every option an event can pay out to.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const cfg = await stripeConfig();
  const rows = await q('SELECT * FROM payees ORDER BY lower(name)');
  if (cfg) for (const r of rows) {
    if (!r.stripe_account) continue;
    try { const st = await refreshAccount(cfg.secret, r.stripe_account, stripeApi); r.stripe_state = st; await q(`UPDATE payees SET stripe_state = $2, connected_at = CASE WHEN $3 THEN coalesce(connected_at, now()) ELSE connected_at END WHERE id = $1`, [r.id, JSON.stringify(st), st.chargesEnabled]); } catch (e) {}
  }
  const base = await site();
  const plans = await membershipPlans();
  return json({ stripe: !!cfg, mode: cfg ? cfg.mode : null, payees: rows.map((r) => out(r, base)), options: await payoutOptions(), countries: COUNTRIES,
    plans: Object.keys(plans).filter((k) => plans[k].kind === 'plan').map((k) => ({ key: k, name: plans[k].name, price: plans[k].price })), splits: await getSplits() });
});
// Staff: add a payout account. TWA then sends the connect link to that organization.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const b = await readJson(req);
  const name = String(b.name || '').trim().slice(0, 160);
  if (!name) return fail('Enter the organization\'s name.');
  const email = String(b.email || '').trim().slice(0, 200);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email, or leave it blank.');
  const country = COUNTRIES[b.country] ? b.country : 'US';
  const r = (await q('INSERT INTO payees (name, email, country, connect_token) VALUES ($1, $2, $3, $4) RETURNING *', [name, email, country, randomBytes(24).toString('base64url')]))[0];
  return json(out(r, await site()));
});

// Staff: membership splits, e.g. { 'preferred-plus': { payee: 'payee:1', amount: 100 } } (dollars per payment).
export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req), plans = await membershipPlans(), opts = (await payoutOptions()).map((o) => o.value), out = {};
  for (const k of Object.keys(plans)) {
    const v = (b.splits || {})[k]; if (!v || !v.payee) continue;
    if (!opts.includes(v.payee)) return fail('Choose a connected payout account for ' + plans[k].name + '.');
    const amt = Math.round((Number(String(v.amount).replace(/[$,\s]/g, '')) || 0) * 100) / 100;
    if (!(amt > 0)) return fail('Enter the amount to send for ' + plans[k].name + '.');
    if (amt >= plans[k].price) return fail('The share for ' + plans[k].name + ' must be less than its price ($' + plans[k].price + ').');
    out[k] = { payee: v.payee, amount: amt };
  }
  await putSplits(out, a.id);
  return json({ ok: true, splits: out });
});
