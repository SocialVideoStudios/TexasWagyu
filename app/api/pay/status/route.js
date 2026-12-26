import { q } from '../../../../lib/db.js';
import { json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig } from '../../../../lib/stripe.js';
import { confirmSession } from '../../../../lib/payments.js';
export const dynamic = 'force-dynamic';

// After Stripe sends the buyer back: what they paid for, and whether it's confirmed. Needs the session id from Stripe.
export const GET = handler(async (req) => {
  const sid = new URL(req.url).searchParams.get('session_id') || '';
  if (!/^cs_[A-Za-z0-9_]+$/.test(sid)) return fail('Payment not found', 404);
  let p = (await q('SELECT * FROM payments WHERE stripe_session = $1', [sid]))[0];
  if (!p) return fail('Payment not found', 404);
  if (p.status === 'pending') { const cfg = await stripeConfig(); if (cfg) { try { p = (await confirmSession(cfg, sid)) || p; } catch (e) {} } }
  return json({ status: p.status, kind: p.kind, description: p.description, amount: p.amount_cents / 100, name: p.name, email: p.email, ref: p.ref, meta: { plan: p.meta && p.meta.plan, event: p.meta && p.meta.event, conxSeparate: p.meta && p.meta.conxSeparate, payout: p.meta && p.meta.payout, direct: !!(p.meta && p.meta.direct), offeringId: p.meta && p.meta.offeringId, partnerBuys: (p.meta && p.meta.partnerBuys) || [], step: p.meta && p.meta.step, twaAmount: p.meta && p.meta.twaAmount, package: p.meta && p.meta.package, mode: p.meta && p.meta.mode, herdyard: !!(p.meta && p.meta.herdyard), herdyardSites: !!(p.meta && p.meta.herdyardSites), jointOffers: (p.kind === 'joint' && p.meta && p.meta.offers) || [], offers: (p.meta && p.meta.offers) || [] } });
});
