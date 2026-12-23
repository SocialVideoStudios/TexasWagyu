// Industry Partner + offering data, shaped for the browser (same field names the pages use).
import { q } from './db.js';
import { billingOut, poolsFor, poolOf } from './partner-billing.js';

const iso = (d) => (d ? new Date(d).toISOString() : '');
const logoUrl = (p) => (p.logo ? '/api/logo/' + encodeURIComponent(p.id) + '?v=' + new Date(p.updated_at).getTime() : '');

export function shapeOffering(o, { hideCode = false } = {}) {
  return { id: o.id, title: o.title, description: o.description, link: o.link, hasDiscount: o.has_discount, discountType: o.discount_type,
    discountValue: o.discount_value, price: o.price || '', pricePeriod: o.price_period || 'once', afterType: o.after_type || '', afterValue: o.after_value || '', redeemMethods: o.redeem_methods || '', callPhone: hideCode ? '' : (o.call_phone || ''), redeemNote: hideCode ? '' : o.redeem_note, code: hideCode ? '' : o.code, redeem: hideCode ? '' : o.redeem, estSavings: o.est_savings, expires: o.expires,
    status: o.status, inCheckout: o.in_checkout, order: o.sort_order, submittedAt: iso(o.submitted_at) };
}
export function shapePartner(p, offerings, { publicView = false, pools = null, showCodes = false } = {}) {
  const base = { id: p.id, company: p.company, logo: logoUrl(p), logoStatus: p.logo_status, website: p.website, category: p.category,
    paidAt: iso(p.paid_at), paidUntil: iso(p.paid_until), createdAt: iso(p.created_at) };
  if (!publicView) Object.assign(base, { ein: p.ein, contactName: p.contact_name, email: p.email, phone: p.phone, description: p.description, memberId: p.member_id, association: !!p.association, billing: billingOut(p, poolOf(p, pools)) });
  else base.description = p.description;
  base.offerings = offerings.map((o) => shapeOffering(o, { hideCode: publicView && !showCodes })); // active members see codes
  return base;
}

export async function loadPartners(where = 'TRUE', params = [], opts = {}) {
  const partners = await q(`SELECT * FROM partners WHERE ${where} ORDER BY lower(company)`, params);
  if (!partners.length) return [];
  const offers = await q('SELECT * FROM offerings WHERE partner_id = ANY($1) ORDER BY sort_order, created_at', [partners.map((p) => p.id)]);
  const pools = opts.publicView ? null : await poolsFor(partners);
  return partners.map((p) => {
    let os = offers.filter((o) => o.partner_id === p.id);
    if (opts.publicView) os = os.filter((o) => o.status === 'approved');
    return shapePartner(p, os, Object.assign({}, opts, { pools }));
  });
}

export const CONTENT_FIELDS = ['title', 'description', 'link', 'has_discount', 'discount_type', 'discount_value', 'code', 'redeem', 'est_savings', 'expires', 'price', 'price_period', 'after_type', 'after_value', 'redeem_methods', 'call_phone', 'redeem_note'];
export function offeringFromClient(o) {
  const s = (v, n = 2000) => String(v ?? '').trim().slice(0, n);
  return { title: s(o.title, 200), description: s(o.description), link: s(o.link, 500), has_discount: !!o.hasDiscount,
    discount_type: ['percent', 'amount', 'free', 'trial'].includes(o.discountType) ? o.discountType : 'percent', discount_value: s(o.discountValue, 120),
    code: s(o.code, 80), redeem: s(o.redeem, 300), est_savings: s(o.estSavings, 20).replace(/[$,]/g, ''), expires: /^\d{4}-\d{2}-\d{2}$/.test(o.expires || '') ? o.expires : '',
    price: s(o.price, 20).replace(/[$,]/g, ''), price_period: ['once', 'month', 'year'].includes(o.pricePeriod) ? o.pricePeriod : 'once',
    after_type: o.discountType === 'trial' && ['percent', 'amount'].includes(o.afterType) ? o.afterType : '',
    redeem_methods: String(o.redeemMethods || '').split(',').filter((m) => ['auto', 'code', 'call', 'visit'].includes(m)).join(','), call_phone: s(o.callPhone, 40), redeem_note: o.redeemNote == null ? null : s(o.redeemNote, 300),
    after_value: o.discountType === 'trial' && ['percent', 'amount'].includes(o.afterType) ? s(o.afterValue, 20).replace(/[%$,]/g, '') : '' };
}
