import { headers } from 'next/headers';
import { q, token } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../lib/stripe.js';
import { refreshAccount, COUNTRIES } from '../../../../lib/payouts.js';
import { getPricing, savePricing, membershipPlans } from '../../../../lib/pricing.js';
export const dynamic = 'force-dynamic';
async function site() { const h = await headers(); return (h.get('x-forwarded-proto') || 'https').split(',')[0] + '://' + (h.get('x-forwarded-host') || h.get('host')); }

// Industry Partners staff can pick as the partner association of a joint package, with their Stripe status.
async function partnerList(usedIds) {
  const cfg = await stripeConfig(), base = await site();
  const rows = await q(`SELECT p.*, m.name AS member_name FROM partners p LEFT JOIN members m ON m.id = p.member_id
                        WHERE p.association OR p.id = ANY($1) OR p.paid_until IS NOT NULL ORDER BY p.association DESC, lower(p.company)`, [usedIds]);
  const out = [];
  for (const r of rows) {
    let st = r.stripe_state || {};
    if (cfg && r.stripe_account && r.stripe_mode === cfg.mode) {
      try { st = await refreshAccount(cfg.secret, r.stripe_account, stripeApi); await q(`UPDATE partners SET stripe_state = $2, stripe_connected_at = CASE WHEN $3 THEN coalesce(stripe_connected_at, now()) ELSE stripe_connected_at END WHERE id = $1`, [r.id, JSON.stringify(st), st.chargesEnabled]); } catch (e) {}
    }
    const wrongMode = !!(cfg && r.stripe_mode && r.stripe_mode !== cfg.mode);
    out.push({ id: r.id, company: r.company || 'Industry Partner', association: !!r.association, email: r.email || '', contact: r.contact_name || '', country: r.country || 'US',
      member: r.member_name || '', paidUntil: r.paid_until, started: !!r.stripe_account, connected: !!(r.stripe_account && st.chargesEnabled && !wrongMode), wrongMode, legacy: !!st.legacy, mode: r.stripe_mode,
      stripeName: st.name || '', link: r.connect_token ? base + '/api/partner/connect?t=' + r.connect_token : '' });
  }
  return out;
}

export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const pricing = await getPricing(), plans = await membershipPlans(), cfg = await stripeConfig();
  const used = pricing.packages.map((x) => x.partnerId).filter(Boolean);
  return json({ pricing, today: Object.fromEntries(Object.entries(plans).map(([k, v]) => [k, v.price])), partners: await partnerList(used), countries: COUNTRIES,
    stripe: !!cfg, mode: cfg ? cfg.mode : null });
});

export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const r = await savePricing(await readJson(req), a);
  if (r.error) return fail(r.error);
  return json({ ok: true, pricing: r.pricing });
});

// Staff: add a partner association as an Industry Partner ({ company, contact, email, country, website }),
// or make a Stripe connect link for an existing partner ({ action: 'link', partnerId }).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req);
  if (b.action === 'link') {
    const p = (await q('SELECT id, connect_token FROM partners WHERE id = $1', [String(b.partnerId || '')]))[0];
    if (!p) return fail('That partner wasn\'t found.', 404);
    if (!p.connect_token) await q('UPDATE partners SET connect_token = $2, updated_at = now() WHERE id = $1', [p.id, token(24)]);
    return json({ partners: await partnerList([p.id]) });
  }
  const company = String(b.company || '').trim().slice(0, 200);
  if (company.length < 2) return fail('Enter the association\'s name.');
  const email = String(b.email || '').trim().slice(0, 200);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email, or leave it blank.');
  const website = String(b.website || '').trim().slice(0, 300);
  if (website && !/^https?:\/\/\S+\.\S+/.test(website)) return fail('Enter the website starting with https://, or leave it blank.');
  if ((await q('SELECT 1 FROM partners WHERE association AND lower(company) = lower($1)', [company])).length) return fail(company + ' is already set up. Choose it from the list.');
  const country = COUNTRIES[b.country] ? b.country : 'US';
  // An association partner is an Industry Partner that TWA doesn't charge (complimentary), renewed yearly by staff.
  const r = (await q(`INSERT INTO partners (id, company, contact_name, email, website, category, country, association, connect_token, fee_discount_type, fee_note, fee_set_by, paid_at, paid_until, offering_slots)
      VALUES ($1, $2, $3, $4, $5, 'Association', $6, TRUE, $7, 'free', 'Partner association in a joint membership package', $8, now(), now() + interval '1 year', 1) RETURNING id`,
    ['partner-' + token(9), company, String(b.contact || '').trim().slice(0, 160), email, website, country, token(24), a.name || a.email || 'Staff']))[0];
  return json({ id: r.id, partners: await partnerList([r.id]) });
});
