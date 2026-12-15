// Records payments taken through Stripe Checkout and applies their effects.
import { q } from './db.js';
import { stripeApi } from './stripe.js';

export function payOut(r) {
  return {
    id: r.id, kind: r.kind, ref: r.ref, description: r.description, name: r.name, email: r.email,
    amount: (r.amount_cents || 0) / 100, currency: r.currency, status: r.status, mode: r.mode,
    stripeSession: r.stripe_session, paymentIntent: r.stripe_payment_intent, meta: r.meta || {},
    split: r.transfer_id ? { amount: r.transfer_cents / 100, to: r.transfer_to, reversed: !!r.transfer_reversed } : null, splitError: r.transfer_error || null,
    payout: r.account ? { account: r.account, twaShare: (r.app_fee_cents || 0) / 100, to: r.meta && r.meta.payout } : null,
    createdAt: r.created_at, paidAt: r.paid_at,
  };
}

// Marks a payment paid once (safe to call again) and applies what it pays for.
export async function markPaid(paymentId, intent) {
  const rows = await q(`UPDATE payments SET status = 'paid', paid_at = coalesce(paid_at, now()), stripe_payment_intent = coalesce($2, stripe_payment_intent), updated_at = now()
                        WHERE id = $1 AND status <> 'paid' RETURNING *`, [paymentId, intent || null]);
  const p = rows[0];
  if (!p) return null; // already handled
  if (p.kind === 'event' && p.ref) {
    await q(`UPDATE event_registrations SET payment_status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() WHERE ref = $1`, [p.ref]);
  } else if (p.kind === 'booking' && p.meta && p.meta.bookingId) { // event registration (lib/registration.js)
    await q(`UPDATE reg_bookings SET status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() WHERE id = $1 AND status IN ('pending', 'cancelled')`, [p.meta.bookingId]);
  } else if (p.kind === 'partner' && p.meta && p.meta.memberId) {
    const { applyPartnerCharge, memberPartner } = await import('./partner-billing.js');
    const pt = p.meta.partnerId ? { id: p.meta.partnerId } : await memberPartner(p.meta.memberId); // older payments named only the member
    if (pt) await applyPartnerCharge(pt.id, p.meta.action || 'renew');
    if (p.meta.action === 'offering') { // next year's automatic renewal includes the new offering
      try { const { stripeConfig } = await import('./stripe.js'); const cfg = await stripeConfig(); const { updatePartnerRenewal } = await import('./subscriptions.js'); if (cfg) await updatePartnerRenewal(cfg, p.meta.memberId); } catch (e) { console.error('[partner renewal price]', e.message); }
    }
  } else if (p.kind === 'test') { // staff $1 test (stripe-test.html): forward the optional partner share
    try { const { sendItemTransfers } = await import('./payouts.js'); await sendItemTransfers(p.id); } catch (e) { console.error('[test items]', e); }
  } else if (p.kind === 'membership' && p.email) {
    await q(`UPDATE members SET status = 'Active' WHERE lower(email) = lower($1)`, [p.email]);
    if (p.meta && p.meta.conxRef) await q(`UPDATE event_registrations SET payment_status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() WHERE ref = $1`, [p.meta.conxRef]);
    try { const { sendMembershipSplit } = await import('./payouts.js'); await sendMembershipSplit(p.id); } catch (e) { console.error('[membership split]', e); }
    try { const { sendItemTransfers } = await import('./payouts.js'); await sendItemTransfers(p.id); } catch (e) { console.error('[partner items]', e); }
  }
  return p;
}

// When the browser comes back from Stripe, double-check the session directly (covers a missing or slow webhook).
export async function confirmSession(cfg, sessionId) {
  const p = (await q('SELECT * FROM payments WHERE stripe_session = $1', [sessionId]))[0];
  if (!p) return null;
  const direct = p.account && !(p.meta && p.meta.charge === 'destination'); // older event payouts were charged on the partner's own account
  const s = await stripeApi(cfg.secret, 'GET', 'checkout/sessions/' + encodeURIComponent(sessionId), null, direct ? p.account : undefined);
  if (s.payment_status === 'paid' || s.payment_status === 'no_payment_required') {
    const { intentForSession, rememberSessionSubscription } = await import('./subscriptions.js');
    await markPaid(p.id, await intentForSession(cfg, s));
    if (s.subscription) { try { await rememberSessionSubscription(cfg, s, p); } catch (e) { console.error('[subscription]', e.message); } }
  }
  else if (s.status === 'expired') await q(`UPDATE payments SET status = 'expired', updated_at = now() WHERE id = $1 AND status = 'pending'`, [p.id]);
  return (await q('SELECT * FROM payments WHERE id = $1', [p.id]))[0];
}
