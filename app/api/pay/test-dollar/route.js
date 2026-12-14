import { headers } from 'next/headers';
import { createHash } from 'node:crypto';
import { q } from '../../../../lib/db.js';
import { json, fail, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
export const dynamic = 'force-dynamic';
// The bare $1 test page (stripe-test.html): a real $1 Stripe Checkout, no sign-in. Because $1 checkouts are what card
// testers look for, it's limited: 3 per visitor per hour and 20 a day in total. Refunds are done in Stripe.
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const cfg = await stripeConfig(); if (!cfg) return fail('Card payments are switched off on the website right now (the Stripe keys need entering in Admin → Settings → Payments).', 503);
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const who = createHash('sha256').update('t1:' + ip).digest('hex').slice(0, 16);
  const mine = (await q(`SELECT count(*)::int AS n FROM payments WHERE kind = 'test' AND meta->>'who' = $1 AND created_at > now() - interval '1 hour'`, [who]))[0].n;
  if (mine >= 3) return fail('That’s 3 test payments this hour. Please wait a while.', 429);
  const all = (await q(`SELECT count(*)::int AS n FROM payments WHERE kind = 'test' AND created_at > now() - interval '1 day'`))[0].n;
  if (all >= 20) return fail('The daily limit for test payments has been reached. Try again tomorrow.', 429);
  const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
  const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta) VALUES ('test', 'TEST', 'TWA $1 test payment', '', '', 100, $1, $2) RETURNING id`,
    [cfg.mode, JSON.stringify({ test: true, who, page: 'bare' })]))[0];
  try {
    const s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', {
      mode: 'payment', client_reference_id: String(pay.id),
      success_url: site + '/stripe-test.html?session_id={CHECKOUT_SESSION_ID}', cancel_url: site + '/stripe-test.html?payment=cancelled',
      line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: 100, product_data: { name: 'TWA $1 test payment' } } } },
      metadata: { payment_id: String(pay.id), kind: 'test', ref: 'TEST' },
      payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'test', ref: 'TEST' }, description: 'Texas Wagyu Association · $1 test payment' },
    });
    await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
    return json({ url: s.url });
  } catch (e) {
    await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]);
    return fail('Stripe couldn’t start the payment: ' + e.message, 502);
  }
});
