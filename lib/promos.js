// Industry Partner promotions: a sign-up pop-up a partner builds once in their member dashboard. It's shown in the
// membership sign-up funnel (after the plan is chosen, before checkout) and as a stand-alone pop-up/button
// (promo.html?p=<id>). Its "yes" button adds one of the partner's approved offers to the Member Benefits cart, so it's
// paid for in the same checkout. TWA approves each version before it goes live (draft → pending → live).
import { q, token } from './db.js';

const S = (v, n = 300) => String(v == null ? '' : v).trim().slice(0, n);
export const TWA = { company: 'Texas Wagyu Association', logo: '/assets/twa-texas-logo.png' };
// Where the yes button sends people: a site path or an https link.
export function cleanLink(v) { v = S(v, 500); if (/^\/[^\s]*$/.test(v) && !v.startsWith('//')) return v; try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch (e) { return ''; } }
const IMG = /^[a-zA-Z0-9_-]{8,40}$/;
export const MAX_PER_MEMBER = 8;
export const MAX_FUNNEL = 3; // at most this many partner pop-ups in one sign-up, so it doesn't become a wall of ads
export const MAX_SCROLL = 5; // pop-up banners shown as visitors scroll (one per page view, rotated)
// Pages a scroll pop-up may never cover (dashboards, checkout, registration, the pop-up pages themselves).
export const NO_SCROLL_PAGES = /^\/(admin|member-dashboard|member-login|membership-checkout|payment-complete|promo|registration|ticket)/;
export function cleanPages(v) {
  return [...new Set(String(v || '').split(/[\s,]+/).map((x) => x.trim().replace(/^https?:\/\/[^/]+/i, '')).filter(Boolean).map((x) => (x.startsWith('/') ? x : '/' + x)).map((x) => (x === '/index.html' ? '/' : x)).filter((x) => /^\/[a-z0-9._/-]*$/i.test(x) && !NO_SCROLL_PAGES.test(x)))].slice(0, 30).join(', ');
}

export function cleanDraft(b) {
  b = b || {};
  const bullets = (Array.isArray(b.bullets) ? b.bullets : []).slice(0, 3).map((x) => ({ title: S(x && x.title, 60), text: S(x && x.text, 160) }));
  while (bullets.length < 3) bullets.push({ title: '', text: '' });
  const pct = (v, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : d; };
  return {
    action: ['offer', 'link', 'join'].includes(b.action) ? b.action : 'offer', link: cleanLink(b.link),
    offerId: S(b.offerId, 60), kicker: S(b.kicker, 48), headline: S(b.headline, 90), highlight: S(b.highlight, 40), lead: S(b.lead, 320),
    dealTitle: S(b.dealTitle, 50), dealSub: S(b.dealSub, 80), dealPill: S(b.dealPill, 40), cta: S(b.cta, 40), decline: S(b.decline, 50),
    bullets, footnote: S(b.footnote, 160), color: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color.toLowerCase() : '#b0167a',
    bannerMode: b.bannerMode === 'upload' ? 'upload' : 'build', banner: IMG.test(b.banner || '') ? b.banner : '', photo: IMG.test(b.photo || '') ? b.photo : '',
    bannerTitle: S(b.bannerTitle, 40), bannerSub: S(b.bannerSub, 60), bannerLabel: S(b.bannerLabel, 40), focusX: pct(b.focusX, 50), focusY: pct(b.focusY, 50),
  };
}
// What a promotion needs before it can be sent for approval.
export function missing(d, offerOk) {
  const m = [];
  if (d.action === 'link') { if (!d.link) m.push('add the link the button goes to'); }
  else if (d.action === 'offer' && (!d.offerId || !offerOk)) m.push('choose an approved offer for the button');
  if (!d.headline) m.push('add a headline');
  if (!d.lead) m.push('add a short description');
  if (!d.cta) m.push('add the button text');
  if (d.bannerMode === 'upload' ? !d.banner : !d.photo && !d.bannerTitle) m.push(d.bannerMode === 'upload' ? 'upload a banner image' : 'add a photo or a banner title');
  return m;
}
const priceText = (o) => {
  const n = Number(o.price);
  if (!o.price || !(n > 0)) return 'Free with membership';
  return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + (o.price_period === 'month' ? '/month' : o.price_period === 'year' ? '/year' : '');
};
// Everything the shared renderer (dist/assets/twa-promo.js) needs for one version (draft or live).
export function renderData(row, version, partner, offer) {
  const d = cleanDraft(version);
  const img = (id) => (id ? '/api/promo-image/' + encodeURIComponent(id) : '');
  return Object.assign(d, {
    id: row.id, twa: !partner, company: partner ? partner.company || '' : TWA.company,
    logo: !partner ? TWA.logo : partner.logo && partner.logo_status !== 'rejected' ? '/api/logo/' + encodeURIComponent(partner.id) + '?v=' + new Date(partner.updated_at).getTime() : '',
    bannerUrl: img(d.banner), photoUrl: img(d.photo),
    offer: d.action === 'offer' && offer ? { id: offer.id, title: offer.title, price: priceText(offer), amount: Number(offer.price) > 0 ? Number(offer.price) : 0 } : null,
  });
}
async function offersFor(partnerIds) {
  if (!partnerIds.length) return [];
  return q(`SELECT id, partner_id, title, price, price_period, status, expires FROM offerings WHERE partner_id = ANY($1) ORDER BY sort_order, created_at`, [partnerIds]);
}
const offerLive = (o) => o && o.status === 'approved' && !(o.expires && o.expires < new Date().toISOString().slice(0, 10));

// The member's promotions (all their partner companies), with both versions shaped for previews.
export async function mine(memberId) {
  const partners = await q(`SELECT * FROM partners WHERE member_id = $1 ORDER BY (paid_until IS NULL), created_at, id`, [memberId]);
  const ids = partners.map((p) => p.id);
  const rows = ids.length ? await q(`SELECT * FROM partner_promos WHERE partner_id = ANY($1) ORDER BY created_at`, [ids]) : [];
  const offers = await offersFor(ids);
  return {
    companies: partners.map((p) => ({ id: p.id, company: p.company || 'Company name not entered', active: !!(p.paid_until && new Date(p.paid_until) > new Date()),
      logo: p.logo ? '/api/logo/' + encodeURIComponent(p.id) + '?v=' + new Date(p.updated_at).getTime() : '',
      offers: offers.filter((o) => o.partner_id === p.id).map((o) => ({ id: o.id, title: o.title || 'Untitled offer', status: o.status, live: offerLive(o), price: priceText(o) })) })),
    promos: rows.map((r) => promoOut(r, partners.find((p) => p.id === r.partner_id), offers)),
    limit: MAX_PER_MEMBER,
  };
}
export function promoOut(r, partner, offers) {
  // A partner's banner can only use its own offers; TWA's banners can use any partner's.
  const off = (v) => offers.find((o) => o.id === (v && v.offerId) && (!r.partner_id || o.partner_id === r.partner_id));
  return { id: r.id, partnerId: r.partner_id, status: r.status, reviewNote: r.review_note, funnel: r.funnel, sort: r.sort_order, scroll: !!r.scroll, scrollPages: r.scroll_pages || '', scrollPct: r.scroll_pct || 50,
    submittedAt: r.submitted_at, approvedAt: r.approved_at, updatedAt: r.updated_at, hasLive: !!r.live,
    draft: renderData(r, r.draft, partner, off(r.draft)), live: r.live ? renderData(r, r.live, partner, off(r.live)) : null,
    missing: missing(cleanDraft(r.draft), offerLive(off(r.draft))) };
}
// Approved pop-up banners that can show right now: the partner is paid up (TWA's own banners have no partner), and a
// banner whose button adds an offer needs that offer approved, unexpired and its partner paid up.
export async function livePromos({ funnelOnly = false, scrollOnly = false, id = null } = {}) {
  const rows = await q(`SELECT pr.*, CASE WHEN p.id IS NULL THEN NULL ELSE row_to_json(p.*) END AS partner FROM partner_promos pr LEFT JOIN partners p ON p.id = pr.partner_id
    WHERE pr.live IS NOT NULL AND pr.status IN ('approved', 'pending', 'rejected', 'draft') AND (pr.partner_id IS NULL OR p.paid_until > now())
      ${funnelOnly ? 'AND pr.funnel' : ''} ${scrollOnly ? 'AND pr.scroll' : ''} ${id ? 'AND pr.id = $1' : ''} ORDER BY pr.sort_order, pr.approved_at`, id ? [id] : []);
  const ids = [...new Set(rows.map((r) => (r.live || {}).offerId).filter(Boolean))];
  const offers = ids.length ? await q(`SELECT o.id, o.partner_id, o.title, o.price, o.price_period, o.status, o.expires FROM offerings o JOIN partners p ON p.id = o.partner_id WHERE o.id = ANY($1) AND p.paid_until > now()`, [ids]) : [];
  const out = [];
  for (const r of rows) {
    const v = cleanDraft(r.live);
    const o = offers.find((x) => x.id === v.offerId && (!r.partner_id || x.partner_id === r.partner_id));
    if (v.action === 'offer' && !offerLive(o)) continue;
    if (v.action === 'link' && !v.link) continue;
    if (funnelOnly && v.action === 'join') continue; // they're already joining
    const d = renderData(r, r.live, r.partner, o);
    if (scrollOnly) Object.assign(d, { pages: (r.scroll_pages || '').split(',').map((x) => x.trim()).filter(Boolean), pct: r.scroll_pct || 50 });
    out.push(d);
  }
  return funnelOnly ? out.slice(0, MAX_FUNNEL) : scrollOnly ? out.slice(0, MAX_SCROLL) : out;
}
// Staff builder: TWA's own banners, shaped like a partner's list (one "company": TWA, whose button can add any offer).
export async function twaOwn() {
  const rows = await q(`SELECT * FROM partner_promos WHERE partner_id IS NULL ORDER BY created_at`);
  const offers = await q(`SELECT o.id, o.partner_id, o.title, o.price, o.price_period, o.status, o.expires, p.company FROM offerings o JOIN partners p ON p.id = o.partner_id
    WHERE o.status = 'approved' AND p.paid_until > now() ORDER BY p.company, o.sort_order`);
  return {
    companies: [{ id: 'twa', company: TWA.company, active: true, logo: TWA.logo,
      offers: offers.map((o) => ({ id: o.id, title: (o.company ? o.company + ': ' : '') + (o.title || 'Untitled offer'), status: o.status, live: offerLive(o), price: priceText(o) })) }],
    promos: rows.map((r) => Object.assign(promoOut(r, null, offers), { partnerId: 'twa' })),
    limit: 30, admin: true,
  };
}
export async function saveImage(promoId, dataUrl) {
  const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'Use a JPG, PNG or WebP image.' };
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > 2.5 * 1024 * 1024) return { error: 'That image is too large. Use one under 2.5 MB.' };
  const id = 'im' + token(12).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  await q('INSERT INTO promo_images (id, promo_id, mime, data) VALUES ($1, $2, $3, $4)', [id, promoId, m[1], buf]);
  return { id, url: '/api/promo-image/' + id };
}
// Remove uploaded images neither version uses any more.
export async function pruneImages(promoId) {
  const r = (await q('SELECT draft, live FROM partner_promos WHERE id = $1', [promoId]))[0];
  if (!r) return;
  const keep = [r.draft && r.draft.banner, r.draft && r.draft.photo, r.live && r.live.banner, r.live && r.live.photo].filter(Boolean);
  await q(`DELETE FROM promo_images WHERE promo_id = $1 AND NOT (id = ANY($2)) AND created_at < now() - interval '1 day'`, [promoId, keep]);
}
export const newId = () => 'pr' + token(9).replace(/[^a-zA-Z0-9]/g, '').slice(0, 14);
