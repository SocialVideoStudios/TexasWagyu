import { loadPartnerPrices } from '../../../../lib/partner-billing.js';
import { headers } from 'next/headers';
import { q, token } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { loadPartners } from '../../../../lib/partners.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { cleanDiscount, quote, recordPartnerCharge, newPartnerCompany } from '../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await loadPartnerPrices();
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const list = await loadPartners();
  // Which member account each company belongs to (one member can own several partner companies).
  const ids = [...new Set(list.map((p) => p.memberId).filter(Boolean))];
  const mem = ids.length ? await q('SELECT id, name, email FROM members WHERE id = ANY($1)', [ids]) : [];
  for (const p of list) { const m = mem.find((x) => x.id === p.memberId); p.owner = m ? { id: m.id, name: m.name || '', email: m.email || '' } : null; }
  return json({ partners: list });
});

// Staff make a member an Industry Partner: full price, a discount, or free.
// Body: { memberId, discount: 'none'|'percent'|'amount'|'free', discountValue, note, payBy: 'card'|'offline', method }
export const POST = handler(async (req) => {
  await loadPartnerPrices();
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req);
  const m = (await q('SELECT * FROM members WHERE id = $1 AND archived_at IS NULL', [Number(b.memberId) || 0]))[0];
  if (!m) return fail('Choose a member.');
  const d = cleanDiscount(b.discount, b.discountValue); if (d.error) return fail(d.error);
  // One member can have several partner companies; b.company names this one.
  const company = String(b.company || m.company || m.name || '').trim().slice(0, 200);
  if (!company) return fail('Enter the company name.');
  const dup = (await q(`SELECT id FROM partners WHERE member_id = $1 AND lower(company) = lower($2) AND paid_until > now()`, [m.id, company]))[0];
  if (dup) return fail(company + ' is already an active Industry Partner. Use Pricing on its row instead.');
  const by = a.name || a.email || 'Staff', note = String(b.note || '').trim().slice(0, 300);
  let p = await newPartnerCompany(m, company);
  p = (await q(`UPDATE partners SET fee_discount_type = $2, fee_discount_value = $3, fee_note = $4, fee_set_by = $5, updated_at = now() WHERE id = $1 RETURNING *`, [p.id, d.type, d.value, note, by]))[0];
  // The member's partnership is already active: the new company is included, nothing to charge.
  if (d.type !== 'free' && p.paid_until && new Date(p.paid_until) > new Date())
    return json({ partner: (await loadPartners('id = $1', [p.id]))[0], payBy: 'included', total: 0, full: 0, discount: '', url: null, testMode: false });
  const { poolFor } = await import('../../../../lib/partner-billing.js');
  const qt = quote(p, 'join', await poolFor(p));
  const payBy = qt.cents === 0 ? 'free' : b.payBy === 'offline' ? 'offline' : 'card';
  const method = String(b.method || 'Check').trim().slice(0, 40) || 'Check';
  const name = m.name || m.company || '', email = m.email || '';
  let url = null, testMode = false;
  if (payBy !== 'card') {
    await recordPartnerCharge({ partnerId: p.id, memberId: m.id, action: 'join', cents: qt.cents, name, email,
      desc: qt.name + ' · ' + company + (qt.discount ? ' (' + qt.discount + ')' : '') + (payBy === 'offline' ? ' · paid by ' + method.toLowerCase() : '') + ' · added by staff',
      meta: { by, discount: qt.discount || null, fullCents: qt.full, note: note || null, method: payBy === 'offline' ? method : null } });
  } else {
    if (!email) return fail('Card payments need the member\'s email. Add it to their member record first, or record a check or cash payment.');
    const cfg = await stripeConfig(); if (!cfg) return fail('Card payments aren\'t switched on yet. Record it as paid by check or cash instead.', 503);
    testMode = cfg.mode === 'test';
    const h = await headers();
    const site = (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host'));
    const label = qt.name + (qt.discount ? ' (' + qt.discount + ')' : '');
    const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta) VALUES ('partner', $1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      ['PARTNER-' + m.id, label + ' · ' + company + ' · added by staff', name, email, qt.cents, cfg.mode, JSON.stringify({ memberId: m.id, partnerId: p.id, action: 'join', by, discount: qt.discount || null, fullCents: qt.full })]))[0];
    let s;
    try {
      s = await stripeApi(cfg.secret, 'POST', 'checkout/sessions', {
        mode: 'payment', client_reference_id: String(pay.id), customer_email: email,
        success_url: site + '/payment-complete.html?session_id={CHECKOUT_SESSION_ID}', cancel_url: site + '/member-dashboard.html?payment=cancelled',
        line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: qt.cents, product_data: { name: label.slice(0, 250), description: company } } } },
        metadata: { payment_id: String(pay.id), kind: 'partner', ref: 'PARTNER-' + m.id },
        payment_intent_data: { metadata: { payment_id: String(pay.id), kind: 'partner', ref: 'PARTNER-' + m.id }, description: 'Texas Wagyu Association · ' + qt.name },
      });
    } catch (e) { await q(`UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, [pay.id]); return fail('Stripe couldn\'t start the payment: ' + e.message, 502); }
    await q('UPDATE payments SET stripe_session = $2, updated_at = now() WHERE id = $1', [pay.id, s.id]);
    url = s.url;
  }
  return json({ partner: (await loadPartners('id = $1', [p.id]))[0], payBy, method: payBy === 'offline' ? method : null, total: qt.cents / 100, full: qt.full / 100, discount: qt.discount, url, testMode });
});
