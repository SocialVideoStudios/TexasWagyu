// Industry Partner fees. Per year: $495 includes the first offering, the second offering adds $295,
// and each one after that adds $195. Staff can make a partner free or give them a discount, which
// applies to everything they're charged (joining, renewing and adding offerings).
import { q, token } from './db.js';

export const PARTNER_PRICES = { base: 495, second: 295, extra: 195 };
export const partnerFee = (n) => { n = Math.max(1, Number(n) || 0); return PARTNER_PRICES.base + (n >= 2 ? PARTNER_PRICES.second : 0) + Math.max(0, n - 2) * PARTNER_PRICES.extra; };
export const offeringPrice = (have) => (have <= 0 ? PARTNER_PRICES.base : have === 1 ? PARTNER_PRICES.second : PARTNER_PRICES.extra);
const money = (c) => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });

// { type: ''|'percent'|'amount'|'free', value }
export function discountOf(p) { return p ? { type: p.fee_discount_type || '', value: Number(p.fee_discount_value) || 0 } : { type: '', value: 0 }; }
export function discountLabel(d) {
  if (d.type === 'free') return 'Complimentary (free)';
  if (d.type === 'percent' && d.value > 0) return (Math.round(d.value * 100) / 100) + '% off';
  if (d.type === 'amount' && d.value > 0) return money(Math.round(d.value * 100)) + ' off each charge';
  return '';
}
export function applyDiscount(dollars, d) {
  const full = Math.round(dollars * 100);
  let off = 0;
  if (d.type === 'free') off = full;
  else if (d.type === 'percent') off = Math.round(full * Math.min(Math.max(d.value, 0), 100) / 100);
  else if (d.type === 'amount') off = Math.min(full, Math.round(Math.max(d.value, 0) * 100));
  return { full, off, cents: full - off };
}
export function cleanDiscount(type, value) {
  const v = Number(value);
  if (!type || type === 'none') return { type: '', value: 0 };
  if (type === 'free') return { type: 'free', value: 0 };
  if (type === 'percent') { if (!(v > 0 && v <= 100)) return { error: 'Enter a percent between 1 and 100.' }; return { type, value: v }; }
  if (type === 'amount') { if (!(v > 0)) return { error: 'Enter the dollar amount to take off.' }; return { type, value: v }; }
  return { error: 'Unknown discount.' };
}

// What each action costs this partner. action: 'join' | 'renew' | 'offering'
export function quote(p, action) {
  const slots = p ? Math.max(1, p.offering_slots || 1) : 0;
  const d = discountOf(p);
  const base = action === 'join' ? PARTNER_PRICES.base : action === 'renew' ? partnerFee(slots) : offeringPrice(slots);
  const name = action === 'join' ? 'TWA Industry Partner · 1 year · includes 1 offering' : action === 'renew' ? 'TWA Industry Partner renewal · 1 year · ' + slots + ' offering' + (slots === 1 ? '' : 's') : 'TWA Industry Partner · additional offering';
  return Object.assign({ name, discount: discountLabel(d) }, applyDiscount(base, d));
}

// Summary for the partner's own dashboard and the admin page.
export function billingOut(p) {
  const d = discountOf(p);
  return { discountType: d.type, discountValue: d.value, discountLabel: discountLabel(d), note: p.fee_note || '', setBy: p.fee_set_by || '',
    offeringSlots: Math.max(1, p.offering_slots || 1), renewal: quote(p, 'renew').cents / 100, renewalFull: quote(p, 'renew').full / 100, nextOffering: quote(p, 'offering').cents / 100, nextOfferingFull: quote(p, 'offering').full / 100 };
}

// Apply a paid (or free) partner charge.
export async function applyPartnerCharge(memberId, action) {
  if (action === 'join') {
    const ex = (await q('SELECT id FROM partners WHERE member_id = $1', [memberId]))[0];
    if (!ex) {
      const m = (await q('SELECT * FROM members WHERE id = $1', [memberId]))[0] || {};
      await q(`INSERT INTO partners (id, member_id, company, contact_name, email, offering_slots) VALUES ($1,$2,$3,$4,$5,1)`, ['partner-' + token(9), memberId, m.company || '', m.name || '', m.email || '']);
    }
    await q(`UPDATE partners SET paid_at = now(), paid_until = greatest(coalesce(paid_until, now()), now()) + interval '1 year', offering_slots = greatest(coalesce(offering_slots, 0), 1), updated_at = now() WHERE member_id = $1`, [memberId]);
  } else if (action === 'offering') {
    await q(`UPDATE partners SET offering_slots = greatest(coalesce(offering_slots, 1), 1) + 1, updated_at = now() WHERE member_id = $1`, [memberId]);
  } else {
    await q(`UPDATE partners SET paid_at = now(), paid_until = greatest(coalesce(paid_until, now()), now()) + interval '1 year', updated_at = now() WHERE member_id = $1`, [memberId]);
  }
}

// Record a charge that needs no card (free, or paid by check/cash) and apply it.
export async function recordPartnerCharge({ memberId, action, cents, desc, name, email, meta }) {
  await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at) VALUES ('partner', $1, $2, $3, $4, $5, 'manual', $6, 'paid', now())`,
    ['PARTNER-' + memberId, desc, name || '', email || '', cents, JSON.stringify(Object.assign({ memberId, action }, meta || {}))]);
  await applyPartnerCharge(memberId, action);
}
