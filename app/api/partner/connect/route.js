import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { accountParams } from '../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';
// The link TWA sends a partner association in a joint membership package (Admin → Pricing), e.g. AuWA for
// Preferred Plus. Each visit makes a fresh Stripe onboarding link (Stripe's links expire within minutes),
// creating their Standard Stripe account the first time. TWA keeps only the account ID.
export const GET = handler(async (req) => {
  const t = new URL(req.url).searchParams.get('t') || '';
  const page = (msg) => new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Texas Wagyu Association</title><link rel="icon" href="/favicon.ico"><body style="font-family:system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;color:#14213d"><h1 style="font-weight:600">Texas Wagyu Association</h1><p>' + msg + '</p></body>', { status: 400, headers: { 'content-type': 'text/html; charset=utf-8' } });
  const p = /^[A-Za-z0-9_-]{20,}$/.test(t) ? (await q('SELECT * FROM partners WHERE connect_token = $1', [t]))[0] : null;
  if (!p) return page('This connect link isn’t valid. Please ask the Texas Wagyu Association for a new one.');
  const cfg = await stripeConfig();
  if (!cfg) return page('The Texas Wagyu Association hasn’t finished setting up payments yet. Please try this link again later.');
  const h = await headers();
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  let acct = p.stripe_account;
  if (acct && ((p.stripe_mode && p.stripe_mode !== cfg.mode) || (p.stripe_state && p.stripe_state.legacy))) acct = null; // other mode, or an old Standard account: start fresh
  try {
    if (!acct) {
      const a = await stripeApi(cfg.secret, 'POST', 'accounts', accountParams({ country: p.country, email: p.email, name: p.company, metadata: { twa_partner_id: String(p.id) } }));
      acct = a.id;
      await q(`UPDATE partners SET stripe_account = $2, stripe_mode = $3, stripe_state = '{}', updated_at = now() WHERE id = $1`, [p.id, acct, cfg.mode]);
    }
    const link = await stripeApi(cfg.secret, 'POST', 'account_links', { account: acct, type: 'account_onboarding', refresh_url: site + '/api/partner/connect?t=' + encodeURIComponent(t), return_url: site + '/stripe-connected.html' });
    return Response.redirect(link.url, 303);
  } catch (e) {
    return page('Stripe couldn’t start the connection: ' + String(e.message).replace(/[<>&]/g, '') + ' Please let the Texas Wagyu Association know.');
  }
});
