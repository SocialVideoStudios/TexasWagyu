import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { memberPartner } from '../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

// Industry Partners connect their own Stripe account through Stripe Connect (Stripe-hosted onboarding).
// TWA's platform key (Admin → Settings) does the work; only the partner's Stripe account ID is stored here.

// ?partner=<id> picks which of the member's partner companies (one member can have several).
async function mine(req) {
  const m = await currentMember();
  if (!m) return { m: null, p: null };
  const p = await memberPartner(m.id, new URL(req.url).searchParams.get('partner'));
  const companies = (await q('SELECT id, company FROM partners WHERE member_id = $1 ORDER BY (paid_until IS NULL), created_at, id', [m.id])).map((r) => ({ id: r.id, company: r.company || 'Company name not entered' }));
  return { m, p, companies };
}
function state(a) {
  return { chargesEnabled: !!a.charges_enabled, payoutsEnabled: !!a.payouts_enabled, detailsSubmitted: !!a.details_submitted,
    name: (a.business_profile && a.business_profile.name) || (a.settings && a.settings.dashboard && a.settings.dashboard.display_name) || a.email || '',
    due: ((a.requirements && a.requirements.currently_due) || []).length, country: a.country || '', type: a.type || '' };
}
async function status(cfg, p) {
  const base = { available: !!cfg, partner: !!p, mode: cfg ? cfg.mode : null, connected: false, account: null };
  if (!cfg || !p || !p.stripe_account) return base;
  if (p.stripe_mode && p.stripe_mode !== cfg.mode) return Object.assign(base, { modeMismatch: p.stripe_mode });
  try {
    const a = await stripeApi(cfg.secret, 'GET', 'accounts/' + encodeURIComponent(p.stripe_account));
    const st = state(a);
    await q('UPDATE partners SET stripe_state = $2, stripe_connected_at = CASE WHEN $3 THEN coalesce(stripe_connected_at, now()) ELSE stripe_connected_at END WHERE id = $1', [p.id, JSON.stringify(st), st.chargesEnabled]);
    return Object.assign(base, { connected: st.chargesEnabled && st.detailsSubmitted, account: p.stripe_account }, st);
  } catch (e) {
    if (e.status === 404 || /No such account/i.test(e.message)) { await q('UPDATE partners SET stripe_account = NULL, stripe_mode = NULL, stripe_state = \'{}\' WHERE id = $1', [p.id]); return base; }
    return Object.assign(base, { account: p.stripe_account, error: 'Stripe couldn\'t be reached just now.' }, p.stripe_state || {});
  }
}

export const GET = handler(async (req) => {
  const { m, p, companies } = await mine(req);
  if (!m) return fail('Not signed in', 401);
  return json(Object.assign(await status(await stripeConfig(), p), { partnerId: p ? p.id : null, company: p ? p.company : '', companies }));
});

// Start or continue Stripe onboarding. Returns { url } on Stripe.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const { m, p } = await mine(req);
  if (!m) return fail('Not signed in', 401);
  if (!p) return fail('Become an Industry Partner first.', 403);
  const cfg = await stripeConfig();
  if (!cfg) return fail('Payments aren\'t switched on yet. TWA is still setting them up.', 503);
  const h = await headers();
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  let acct = p.stripe_mode === cfg.mode ? p.stripe_account : null;
  try {
    if (!acct) {
      const a = await stripeApi(cfg.secret, 'POST', 'accounts', { type: 'standard', email: p.email || m.email || undefined,
        business_profile: { name: p.company || m.company || undefined, url: /^https?:\/\//.test(p.website || '') ? p.website : undefined },
        metadata: { twa_partner_id: String(p.id), twa_member_id: String(m.id) } });
      acct = a.id;
      await q('UPDATE partners SET stripe_account = $2, stripe_mode = $3, stripe_state = $4 WHERE id = $1', [p.id, acct, cfg.mode, JSON.stringify(state(a))]);
    }
    const link = await stripeApi(cfg.secret, 'POST', 'account_links', { account: acct, type: 'account_onboarding',
      refresh_url: site + '/member-dashboard.html?stripe=refresh&partner=' + encodeURIComponent(p.id) + '#settings', return_url: site + '/member-dashboard.html?stripe=return&partner=' + encodeURIComponent(p.id) + '#settings' });
    return json({ url: link.url });
  } catch (e) {
    if (/connect/i.test(e.message) || /platform/i.test(e.message)) return fail('TWA needs to turn on Stripe Connect before partners can connect. Please let the TWA office know.', 503);
    return fail('Stripe couldn\'t start the setup: ' + e.message, 502);
  }
});

// Disconnect from TWA. The partner's Stripe account itself stays theirs; TWA just forgets it.
export const DELETE = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const { m, p, companies } = await mine(req);
  if (!m) return fail('Not signed in', 401);
  if (p) await q('UPDATE partners SET stripe_account = NULL, stripe_mode = NULL, stripe_state = \'{}\', stripe_connected_at = NULL WHERE id = $1', [p.id]);
  return json(Object.assign(await status(await stripeConfig(), p ? Object.assign({}, p, { stripe_account: null }) : null), { partnerId: p ? p.id : null, company: p ? p.company : '', companies }));
});
