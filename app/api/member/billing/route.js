import { currentMember, json, fail, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { subRows, customerFor, LIVE_STATUSES } from '../../../../lib/subscriptions.js';
import { siteOrigin } from '../../../../lib/pwreset.js';
export const dynamic = 'force-dynamic';
const day = (t) => (t ? new Date(t * 1000).toISOString().slice(0, 10) : null);
// The signed-in member's automatic renewals (membership, Industry Partner).
export const GET = handler(async () => {
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const cfg = await stripeConfig().catch(() => null);
  const rows = cfg ? (await subRows(`(value->>'memberId')::int = $1`, [m.id])).filter((s) => s.mode === cfg.mode) : [];
  const pick = (kind) => {
    const s = rows.filter((x) => x.kind === kind).sort((a, b) => (LIVE_STATUSES.includes(b.status) ? 1 : 0) - (LIVE_STATUSES.includes(a.status) ? 1 : 0) || String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
    if (!s) return null;
    const on = LIVE_STATUSES.includes(s.status) && !s.cancelAtPeriodEnd;
    return { autoRenew: on, status: s.status, pastDue: s.status === 'past_due', endsOn: s.cancelAtPeriodEnd ? day(s.periodEnd) : null, nextCharge: on ? day(s.periodEnd) : null, amount: s.amount != null ? s.amount / 100 : null };
  };
  return json({ membership: pick('membership'), partner: pick('partner'), canManage: !!(cfg && (await customerFor(cfg, m.id))) });
});
// Opens Stripe's customer portal: turn auto-renew off or on, update the card, see receipts.
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const cfg = await stripeConfig();
  if (!cfg) return fail('Card payments aren\'t switched on yet.', 503);
  const cust = await customerFor(cfg, m.id);
  if (!cust) return fail('There\'s no automatic renewal on your account yet.', 404);
  try {
    const s = await stripeApi(cfg.secret, 'POST', 'billing_portal/sessions', { customer: cust, return_url: (await siteOrigin()) + '/member-dashboard.html#membership' });
    return json({ url: s.url });
  } catch (e) {
    return fail(/configuration/i.test(e.message) ? 'Renewal settings aren\'t set up yet. Please contact the TWA office.' : 'Stripe couldn\'t open your renewal settings: ' + e.message, 502);
  }
});
