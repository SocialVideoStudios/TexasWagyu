import { q } from '../../../../lib/db.js';
import { json, fail } from '../../../../lib/auth.js';
import { stripeConfig, verifySignature } from '../../../../lib/stripe.js';
import { markPaid } from '../../../../lib/payments.js';
export const dynamic = 'force-dynamic';

// Stripe calls this when a Checkout payment finishes. The signature is checked with the webhook signing secret
// saved in Admin → Settings. Add this URL in Stripe → Developers → Webhooks with the checkout.session.* events, charge.refunded,
// and for auto-renewal invoice.paid, customer.subscription.updated and customer.subscription.deleted.
export async function POST(req) {
  const raw = await req.text();
  let cfg;
  try { cfg = await stripeConfig(); } catch (e) { return fail('Unavailable', 503); }
  if (!cfg || !(cfg.webhook || cfg.connectWebhook)) return fail('Webhook not set up', 400);
  // TWA's own payments are signed with the webhook secret; payments on connected accounts (partners, AuWA) with the Connect webhook secret.
  const sig = req.headers.get('stripe-signature');
  if (!verifySignature(raw, sig, cfg.webhook) && !verifySignature(raw, sig, cfg.connectWebhook)) return fail('Bad signature', 400);
  let ev;
  try { ev = JSON.parse(raw); } catch (e) { return fail('Bad payload', 400); }
  const s = ev.data && ev.data.object;
  try {
    if (s && (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded')) {
      const p = (await q('SELECT id FROM payments WHERE stripe_session = $1', [s.id]))[0];
      const id = p ? p.id : Number.parseInt(s.client_reference_id || (s.metadata && s.metadata.payment_id), 10);
      if (id && (s.payment_status === 'paid' || s.payment_status === 'no_payment_required')) {
        const { intentForSession, rememberSessionSubscription } = await import('../../../../lib/subscriptions.js');
        await markPaid(id, await intentForSession(cfg, s));
        if (s.subscription) { const pay = (await q('SELECT * FROM payments WHERE id = $1', [id]))[0]; await rememberSessionSubscription(cfg, s, pay); }
      }
    } else if (s && ev.type === 'invoice.paid') { // an automatic yearly renewal (membership on July 1, or a partnership)
      const { onInvoicePaid } = await import('../../../../lib/subscriptions.js');
      await onInvoicePaid(cfg, s.id);
    } else if (s && (ev.type === 'customer.subscription.updated' || ev.type === 'customer.subscription.deleted')) {
      const { onSubscriptionChange } = await import('../../../../lib/subscriptions.js');
      await onSubscriptionChange(cfg, s);
    } else if (s && (ev.type === 'checkout.session.expired' || ev.type === 'checkout.session.async_payment_failed')) {
      await q(`UPDATE payments SET status = $2, updated_at = now() WHERE stripe_session = $1 AND status = 'pending'`, [s.id, ev.type.endsWith('expired') ? 'expired' : 'failed']);
    } else if (s && ev.type === 'charge.refunded' && s.payment_intent) {
      await q(`UPDATE payments SET status = 'refunded', updated_at = now() WHERE stripe_payment_intent = $1`, [s.payment_intent]);
      if (s.refunded) await q(`UPDATE reg_bookings b SET status = 'refunded', refunded_cents = b.total_cents, updated_at = now() FROM payments p WHERE p.id = b.payment_id AND p.stripe_payment_intent = $1 AND b.status = 'paid'`, [s.payment_intent]);
      if (s.refunded) { const { reverseMembershipSplit, reverseItemTransfers } = await import('../../../../lib/payouts.js'); await reverseMembershipSplit(s.payment_intent); await reverseItemTransfers(s.payment_intent); }
    }
  } catch (e) { console.error('[stripe webhook]', e); return fail('Error', 500); }
  return json({ received: true });
}
