import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { payoutOptions, payoutFor, reverseItemTransfers } from '../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';
// Staff-only $1 test of the real (live) Stripe set-up: stripe-test.html. Optionally $0.50 of it goes to a connected
// Industry Partner (the same transfer path as Member Benefits offers). Refund gives it all back (and reverses the transfer).
const AMOUNT = 100, SHARE = 50;

async function state() {
  const cfg = await stripeConfig();
  const pays = await q(`SELECT * FROM payments WHERE kind = 'test' ORDER BY created_at DESC LIMIT 15`);
  const items = pays.length ? await q('SELECT * FROM payment_items WHERE payment_id = ANY($1)', [pays.map((p) => p.id)]) : [];
  return {
    stripe: cfg ? { mode: cfg.mode, account: cfg.account ? String(cfg.account).slice(-6) : null } : null,
    partners: (await payoutOptions()).filter((o) => o.value.startsWith('partner:')).map((o) => ({ id: o.value.slice(8), name: o.label, ready: o.ready, mode: o.mode || null })),
    payments: pays.map((p) => { const it = items.find((i) => i.payment_id === p.id);
      return { id: p.id, status: p.status, amount: p.amount_cents / 100, mode: p.mode, createdAt: p.created_at, paidAt: p.paid_at, by: p.name, intent: p.stripe_payment_intent ? '…' + p.stripe_payment_intent.slice(-8) : null,
        share: it ? { partner: it.partner_name, amount: it.amount_cents / 100, transfer: it.transfer_id ? '…' + it.transfer_id.slice(-8) : null, error: it.transfer_error, reversed: it.transfer_reversed } : null }; }),
  };
}
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json(await state());
});
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin(); if (!admin) return fail('Not signed in', 401);
  const cfg = await stripeConfig(); if (!cfg) return fail('Stripe isn’t connected yet (Admin → Payments).');
  const b = await readJson(req);
  if (b.action === 'refund') {
    const p = (await q(`SELECT * FROM payments WHERE id = $1 AND kind = 'test'`, [parseInt(b.id, 10)]))[0];
    if (!p) return fail('Test payment not found.', 404);
    if (p.status !== 'paid' || !p.stripe_payment_intent) return fail('Only a paid test can be refunded.');
    try { await stripeApi(cfg.secret, 'POST', 'refunds', { payment_intent: p.stripe_payment_intent, metadata: { test_payment: String(p.id), by: admin.email || '' } }); }
    catch (e) { return fail('Stripe refused the refund: ' + e.message, 502); }
    await q(`UPDATE payments SET status = 'refunded', updated_at = now() WHERE id = $1`, [p.id]);
    try { await reverseItemTransfers(p.stripe_payment_intent); } catch (e) { console.error('[test reverse]', e); }
    return json(Object.assign({ refunded: true }, await state()));
  }
  // New $1 test checkout.
  let share = null;
  if (b.partnerId) {
    const pt = (await q('SELECT id, company FROM partners WHERE id = $1', [String(b.partnerId)]))[0];
    if (!pt) return fail('Partner not found.');
    try { await payoutFor({ payee: 'partner:' + pt.id }, cfg.mode); } catch (e) { return fail(e.message); }
    share = pt;
  }
  const h = await headers(), site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  const name = 'TWA Stripe test' + (share ? ' (50¢ to ' + (share.company || 'partner') + ')' : '');
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta) VALUES ('test', $1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    ['TEST', name, admin.name || admin.email || 'Staff', admin.email || '', AMOUNT, cfg.mode, JSON.stringify({ test: true, by: admin.email || '' })]))[0];
  if (share) await q(`INSERT INTO payment_items (payment_id, offering_id, partner_id, partner_name, title, amount_cents, fee_cents) VALUES ($1, NULL, $2, $3, 'Stripe test share', $4, 0)`, [pay.id, share.id, share.company || '', SHARE]);
  try {
    const s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', {
      mode: 'payment', client_reference_id: String(pay.id), customer_email: admin.email || undefined,
      success_url: site + '/stripe-test.html?session_id={CHECKOUT_SESSION_ID}', cancel_url: site + '/stripe-test.html?payment=cancelled',
      line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: AMOUNT, product_data: { name: name, description: 'Staff test of the live payment set-up. Refund it from the test page.' } } } },
      metadata: { payment_id: String(pay.id), kind: 'test', ref: 'TEST' },
      payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'test', ref: 'TEST' }, description: 'Texas Wagyu Association · Stripe test ($1)' },
    });
    await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
    return json({ url: s.url });
  } catch (e) {
    await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]);
    return fail('Stripe couldn’t start the payment: ' + e.message, 502);
  }
});
