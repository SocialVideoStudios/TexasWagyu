// Industry Partner fees. The partnership belongs to the member: $495 a year includes their first offering, and
// each offering after that adds $99 a year, under any of their companies (prices set in Admin → Pricing).
// Companies are free to add. Paying or renewing activates all of the member's companies together, and their
// offerings share one pool of paid slots. Staff can make one company free (complimentary): it's active on its
// own, its offerings are free and it isn't counted in the pool. Discounts apply to that company's charges.
import { q, token } from './db.js';

export const PARTNER_PRICES = { base: 495, second: 99, extra: 99 };
// Staff set these in Admin → Pricing (settings 'pricing'.partnerFees). Call before quoting.
export async function loadPartnerPrices() {
  try { const r = (await q(`SELECT value FROM settings WHERE key = 'pricing'`))[0]; const f = r && r.value && r.value.partnerFees; if (f) Object.assign(PARTNER_PRICES, f); } catch (e) {}
  return PARTNER_PRICES;
}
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

const isFree = (p) => !!(p && p.fee_discount_type === 'free');
// The member's shared pool: paid offering slots and offerings used, across their companies that aren't free.
// A company with no member, or a free one, is its own pool.
export async function poolsFor(rows) {
  const ids = [...new Set(rows.filter((p) => p.member_id && !isFree(p)).map((p) => p.member_id))];
  const map = {};
  if (ids.length) for (const r of await q(`SELECT member_id, sum(coalesce(offering_slots, 0))::int AS slots,
      sum((SELECT count(*) FROM offerings o WHERE o.partner_id = p.id))::int AS used, count(*)::int AS companies
      FROM partners p WHERE member_id = ANY($1) AND coalesce(fee_discount_type, '') <> 'free' GROUP BY member_id`, [ids])) map[r.member_id] = r;
  return map;
}
export function poolOf(p, pools) {
  if (p && p.member_id && !isFree(p) && pools && pools[p.member_id]) { const r = pools[p.member_id]; return { slots: r.slots, used: r.used, companies: r.companies, shared: true }; }
  return { slots: Math.max(1, (p && p.offering_slots) || 1), used: null, companies: 1, shared: false };
}
export async function poolFor(p) { return poolOf(p, await poolsFor([p])); }

// What each action costs. action: 'join' | 'renew' | 'offering'. `pool` is the member's shared pool (poolFor).
export function quote(p, action, pool) {
  const slots = Math.max(1, pool ? pool.slots : (p && p.offering_slots) || 1);
  const d = discountOf(p);
  const base = action === 'join' ? PARTNER_PRICES.base : action === 'renew' ? partnerFee(slots) : offeringPrice(pool ? pool.slots : slots);
  const name = action === 'join' ? 'TWA Industry Partner · 1 year · includes 1 offering' : action === 'renew' ? 'TWA Industry Partner renewal · 1 year · ' + slots + ' offering' + (slots === 1 ? '' : 's') : 'TWA Industry Partner · additional offering';
  return Object.assign({ name, discount: discountLabel(d) }, applyDiscount(base, d));
}

// Summary for the partner's own dashboard and the admin page.
export function billingOut(p, pool) {
  const d = discountOf(p), pl = pool || poolOf(p, null);
  return { discountType: d.type, discountValue: d.value, discountLabel: discountLabel(d), note: p.fee_note || '', setBy: p.fee_set_by || '',
    offeringSlots: Math.max(1, pl.slots || 1), poolSlots: pl.slots, poolUsed: pl.used, poolCompanies: pl.companies, shared: pl.shared,
    renewal: quote(p, 'renew', pl).cents / 100, renewalFull: quote(p, 'renew', pl).full / 100, joinPrice: quote(p, 'join', pl).cents / 100,
    nextOffering: quote(p, 'offering', pl).cents / 100, nextOfferingFull: quote(p, 'offering', pl).full / 100 };
}

// A member's partner company: the one they picked (by id), or their first one.
export async function memberPartner(memberId, partnerId) {
  if (partnerId) { const p = (await q('SELECT * FROM partners WHERE id = $1 AND member_id = $2', [String(partnerId), memberId]))[0]; if (p) return p; }
  return (await q('SELECT * FROM partners WHERE member_id = $1 ORDER BY (paid_until IS NULL), created_at, id LIMIT 1', [memberId]))[0] || null;
}

// A new partner company for a member (one member can have several). Reuses an unpaid one with the same name,
// so starting checkout twice doesn't make duplicates.
export async function newPartnerCompany(member, company) {
  const name = String(company || member.company || member.name || '').trim().slice(0, 200);
  const ex = (await q(`SELECT * FROM partners WHERE member_id = $1 AND paid_until IS NULL AND lower(coalesce(company, '')) = lower($2) ORDER BY created_at LIMIT 1`, [member.id, name]))[0];
  if (ex) return ex;
  // Added while the member's partnership is active: it's active too, with the same end date (no charge).
  const act = (await q(`SELECT max(paid_until) AS until, max(paid_at) AS at FROM partners WHERE member_id = $1 AND coalesce(fee_discount_type, '') <> 'free' AND paid_until > now()`, [member.id]))[0];
  return (await q(`INSERT INTO partners (id, member_id, company, contact_name, email, phone, offering_slots, paid_at, paid_until) VALUES ($1,$2,$3,$4,$5,$6,0,$7,$8) RETURNING *`,
    ['partner-' + token(9), member.id, name, member.name || '', member.email || '', member.phone || '', act && act.until ? act.at : null, act && act.until ? act.until : null]))[0];
}

// Apply a paid (or free) partner charge to one partner company.
export async function applyPartnerCharge(partnerId, action) {
  const p = (await q('SELECT * FROM partners WHERE id = $1', [partnerId]))[0];
  if (!p) return;
  if (action === 'offering') {
    // One more paid slot. Shared pools count real slots; a free or member-less company never drops below 1.
    await q(`UPDATE partners SET offering_slots = ${p.member_id && !isFree(p) ? 'coalesce(offering_slots, 0)' : 'greatest(coalesce(offering_slots, 1), 1)'} + 1, updated_at = now() WHERE id = $1`, [partnerId]);
    return;
  }
  if (!p.member_id || isFree(p)) { // on its own
    await q(`UPDATE partners SET paid_at = now(), paid_until = greatest(coalesce(paid_until, now()), now()) + interval '1 year', offering_slots = greatest(coalesce(offering_slots, 0), 1), updated_at = now() WHERE id = $1`, [partnerId]);
    return;
  }
  // The member's partnership: one end date for all their (non-free) companies, one year past the latest.
  const cur = (await q(`SELECT max(paid_until) AS until, sum(coalesce(offering_slots, 0))::int AS slots FROM partners WHERE member_id = $1 AND coalesce(fee_discount_type, '') <> 'free'`, [p.member_id]))[0];
  await q(`UPDATE partners SET paid_at = now(), paid_until = greatest(coalesce($2::timestamptz, now()), now()) + interval '1 year', updated_at = now()
           WHERE member_id = $1 AND coalesce(fee_discount_type, '') <> 'free'`, [p.member_id, cur.until]);
  if (!(cur.slots > 0)) await q('UPDATE partners SET offering_slots = 1 WHERE id = $1', [partnerId]); // the included first offering
}

// Record a charge that needs no card (free, or paid by check/cash) and apply it.
export async function recordPartnerCharge({ partnerId, memberId, action, cents, desc, name, email, meta }) {
  await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at) VALUES ('partner', $1, $2, $3, $4, $5, 'manual', $6, 'paid', now())`,
    ['PARTNER-' + memberId, desc, name || '', email || '', cents, JSON.stringify(Object.assign({ memberId, partnerId, action }, meta || {}))]);
  await applyPartnerCharge(partnerId, action);
}
