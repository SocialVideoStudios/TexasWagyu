// Membership pricing, set by staff in Admin → Pricing (settings key 'pricing').
//   plans:       TWA memberships (e.g. Preferred, Lifetime), each yearly or one-time, with an optional scheduled
//                price change (e.g. Preferred goes from $150 to $200 on March 1, 2027).
//   packages:    joint memberships with another association (e.g. Preferred Plus = TWA Preferred + Australian Wagyu
//                Association). The partner association is an Industry Partner record with its own Stripe account;
//                its share of each payment is sent to that account (lib/payouts.js sendMembershipSplit).
//   partnerFees: Industry Partner fees per year: the first offering, the second, and each one after.
// Prices always come from here on the server; the website only displays them (GET /api/pricing).
import { q } from './db.js';
import { getSetting, putSetting } from './stripe.js';
import { PARTNER_PRICES } from './partner-billing.js';
import { fiscalEndLabel } from './fiscal.js';

const BASE_PERKS = ['Full voting rights, including running for office', 'Member pricing at TWA events, with meals and drinks', 'Members-only section of the website',
  'Post on the TWA classifieds', 'The monthly TWA newsletter', '10% off a Herd Yard subscription (code TWA10)', 'A year of American Cattlemen Magazine', 'Recognition on the TWA website and social media'];
export const DEFAULT_PRICING = {
  plans: [
    { key: 'preferred', name: 'Preferred', tagline: 'For Wagyu producers', price: 200, billing: 'year', changeDate: '', changePrice: 0, badge: '', featured: false, perks: BASE_PERKS, note: '', visible: true, order: 1 },
    { key: 'lifetime', name: 'Lifetime', tagline: 'Join once, belong for life', price: 1500, billing: 'once', changeDate: '', changePrice: 0, badge: '', featured: false,
      perks: ['Everything in Preferred, for life', 'Special recognition on the website and at events', 'Special lifetime member ID', 'AuWA dues not included (paid separately each year)'], note: 'Pay once, member for life', visible: true, order: 3 },
  ],
  packages: [
    { key: 'preferred-plus', name: 'Preferred Plus', tagline: 'TWA plus the Australian Wagyu Association', price: 433, billing: 'year', plan: 'preferred', partnerId: '', partnerName: 'Australian Wagyu Association',
      share: 0, badge: 'Save $300', featured: true, perks: ['Everything in Preferred', 'Australian Wagyu Association (AuWA) membership', 'Access to AuWA resources and registry tools'], note: 'Two associations, one membership', visible: false, order: 2 }, // hidden 2026-12-14, kept for later
  ],
  partnerFees: { base: 495, second: 99, extra: 99, productPct: 0 },
};

const money = (n) => Math.round((Number(String(n == null ? '' : n).replace(/[$,\s]/g, '')) || 0) * 100) / 100;
const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const slug = (s) => S(s, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
// A scheduled change starts at midnight Texas time on its date.
export const changeStarts = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? new Date(d + 'T00:00:00-06:00') : null);

export async function getPricing() {
  const saved = await getSetting('pricing');
  const p = saved && Array.isArray(saved.plans) ? saved : JSON.parse(JSON.stringify(DEFAULT_PRICING));
  p.partnerFees = Object.assign({}, DEFAULT_PRICING.partnerFees, p.partnerFees || {});
  p.packages = p.packages || [];
  // One-time change (2026-12-14): Preferred is $199 with no scheduled increase, and Preferred Plus is hidden
  // (kept, so staff can show it again in Admin → Pricing). Applied once to saved pricing, then marked done.
  if (saved && Array.isArray(saved.plans) && !saved.v20261214) {
    const pr = p.plans.find((x) => x.key === 'preferred');
    if (pr) { pr.price = 200; pr.changeDate = ''; pr.changePrice = 0; }
    const pp = p.packages.find((x) => x.key === 'preferred-plus');
    if (pp) pp.visible = false;
    p.v20261214 = true;
    p.v20261218 = true; // already at $200 below
    try { await putSetting('pricing', p); } catch (e) { console.error('[pricing] one-time update failed', e.message); }
  }
  // One-time change (2026-12-18): Preferred is $200 a year (was $199). Staff edits in Admin → Pricing win afterwards.
  if (saved && Array.isArray(saved.plans) && !p.v20261218) {
    const pr = p.plans.find((x) => x.key === 'preferred');
    if (pr && pr.price === 199) pr.price = 200;
    p.v20261218 = true;
    try { await putSetting('pricing', p); } catch (e) { console.error('[pricing] one-time update failed', e.message); }
  }
  if (!saved) { // first time: carry over a share already set up under Settings → Payout accounts → Membership splits
    const old = ((await getSetting('membership_splits')) || {})['preferred-plus'];
    const pk = p.packages.find((x) => x.key === 'preferred-plus');
    if (old && pk) { pk.share = Number(old.amount) || 0; if (/^partner:/.test(old.payee || '')) pk.partnerId = old.payee.slice(8); else if (old.payee) pk.legacyPayee = old.payee; }
  }
  Object.assign(PARTNER_PRICES, p.partnerFees); // partner-billing.js quotes use these
  return p;
}

// The membership choices checkout accepts, keyed by plan key: TWA plans and joint packages together.
export async function membershipPlans(now = new Date()) {
  const p = await getPricing(), out = {};
  const names = {};
  const ids = p.packages.map((x) => x.partnerId).filter(Boolean);
  if (ids.length) for (const r of await q('SELECT id, company FROM partners WHERE id = ANY($1)', [ids])) names[r.id] = r.company;
  for (const x of p.plans) {
    const ch = changeStarts(x.changeDate), price = ch && now >= ch && x.changePrice > 0 ? x.changePrice : x.price;
    out[x.key] = { kind: 'plan', key: x.key, name: x.name + ' membership', memberType: x.name, price, billing: x.billing, visible: x.visible !== false,
      note: 'TWA membership · ' + (x.billing === 'once' ? 'for life' : 'through ' + fiscalEndLabel(now)), card: x };
  }
  for (const x of p.packages) {
    const partnerName = names[x.partnerId] || x.partnerName || 'partner association';
    out[x.key] = { kind: 'package', key: x.key, name: x.name + ' membership', memberType: x.name, price: x.price, billing: x.billing, visible: x.visible !== false,
      note: 'TWA + ' + partnerName + ' membership · ' + (x.billing === 'once' ? 'one time' : 'through ' + fiscalEndLabel(now)), partnerId: x.partnerId || '', partnerName, share: Number(x.share) || 0,
      legacyPayee: x.legacyPayee || '', card: x };
  }
  return out;
}

// What the website shows: visible cards in order, with today's price and any upcoming change.
export async function publicPricing(now = new Date()) {
  const p = await getPricing(), plans = await membershipPlans(now);
  const logos = {};
  const ids = p.packages.map((x) => x.partnerId).filter(Boolean);
  if (ids.length) for (const r of await q(`SELECT id, logo, logo_status FROM partners WHERE id = ANY($1)`, [ids])) if (r.logo && r.logo_status !== 'rejected') logos[r.id] = r.logo;
  const cards = [...p.plans, ...p.packages].filter((x) => x.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0)).map((x) => {
    const m = plans[x.key], ch = changeStarts(x.changeDate), upcoming = ch && now < ch && x.changePrice > 0 && x.changePrice !== x.price;
    return { key: x.key, kind: m.kind, name: x.name, tagline: x.tagline || '', price: m.price, billing: x.billing, per: x.billing === 'once' ? 'one time' : '/ year',
      badge: x.badge || '', featured: !!x.featured, perks: x.perks || [], note: x.note || '',
      change: upcoming ? { date: x.changeDate, price: x.changePrice } : null, partnerName: m.partnerName || '', partnerLogo: (m.partnerId && logos[m.partnerId]) || '',
      // joint packages are paid in two steps: the partner's share to the partner, then TWA's part
      split: m.kind === 'package' && m.partnerId && m.share > 0 ? { partner: m.share, twa: Math.round((m.price - m.share) * 100) / 100 } : null };
  });
  return { cards, partnerFees: p.partnerFees };
}

// Staff save. Returns { pricing } or { error }.
export async function savePricing(b, admin) {
  const cur = await getPricing();
  const seen = new Set(), errs = [];
  const card = (x, i, kind) => {
    const name = S(x.name, 60);
    if (!name) { errs.push('Give each ' + (kind === 'package' ? 'package' : 'membership') + ' a name.'); return null; }
    let key = S(x.key, 60) || slug(name);
    if (!/^[a-z0-9-]{1,60}$/.test(key)) key = slug(name);
    while (seen.has(key)) key += '-2';
    seen.add(key);
    const price = money(x.price);
    if (!(price >= 1)) errs.push('Enter a price for ' + name + '.');
    const billing = x.billing === 'once' ? 'once' : 'year';
    const perks = (Array.isArray(x.perks) ? x.perks : String(x.perks || '').split('\n')).map((s) => S(s, 140)).filter(Boolean).slice(0, 14);
    const out = { key, name, tagline: S(x.tagline, 120), price, billing, badge: S(x.badge, 30), featured: !!x.featured, perks, note: S(x.note, 120), visible: x.visible !== false, order: Number(x.order) || i + 1 };
    if (kind === 'plan') {
      out.changeDate = /^\d{4}-\d{2}-\d{2}$/.test(x.changeDate || '') ? x.changeDate : '';
      out.changePrice = out.changeDate ? money(x.changePrice) : 0;
      if (out.changeDate && !(out.changePrice >= 1)) errs.push('Enter the new price for ' + name + ' from ' + out.changeDate + ', or clear the date.');
    }
    return out;
  };
  const plans = (b.plans || []).map((x, i) => card(x, i, 'plan')).filter(Boolean);
  if (!plans.length) errs.push('Keep at least one TWA membership.');
  const partnerIds = new Set((await q('SELECT id FROM partners')).map((r) => r.id));
  const packages = (b.packages || []).map((x, i) => {
    const o = card(x, i, 'package'); if (!o) return null;
    o.plan = plans.some((p) => p.key === x.plan) ? x.plan : (plans[0] && plans[0].key) || '';
    o.partnerId = S(x.partnerId, 60);
    if (o.partnerId && !partnerIds.has(o.partnerId)) errs.push('The partner association chosen for ' + o.name + ' no longer exists. Choose another.');
    // Without a partner chosen it can still be sold; the partner's share just isn't sent. An older payout account
    // (Settings → Payout accounts) set up for it keeps receiving the share until a partner association is chosen.
    const old = (cur.packages || []).find((p) => p.key === o.key);
    if (!o.partnerId && old && old.legacyPayee) o.legacyPayee = old.legacyPayee;
    o.share = money(x.share);
    if (o.share < 0) o.share = 0;
    if (o.share >= o.price) errs.push('The partner\'s share of ' + o.name + ' must be less than its price ($' + o.price + ').');
    return o;
  }).filter(Boolean);
  const pf = b.partnerFees || {}, partnerFees = { base: money(pf.base), second: money(pf.second), extra: money(pf.extra), productPct: Math.min(100, Math.max(0, money(pf.productPct))) };
  if (!(partnerFees.base >= 1)) errs.push('Enter the Industry Partner yearly fee.');
  if (partnerFees.second < 0 || partnerFees.extra < 0) errs.push('Offering prices can\'t be negative.');
  if (errs.length) return { error: errs[0] };
  // The one-time-update flags are kept, so a staff save is never overwritten by them later.
  const pricing = { plans, packages, partnerFees, v20261214: true, v20261218: true, updatedBy: (admin && (admin.name || admin.email)) || '', updatedAt: new Date().toISOString() };
  await putSetting('pricing', pricing, admin && admin.id);
  Object.assign(PARTNER_PRICES, partnerFees);
  return { pricing };
}
