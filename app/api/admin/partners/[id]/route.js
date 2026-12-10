import { loadPartnerPrices } from '../../../../../lib/partner-billing.js';
import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { loadPartners } from '../../../../../lib/partners.js';
import { cleanDiscount, recordPartnerCharge, quote } from '../../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

// Staff changes to a partner. Body is one of:
//   { logoStatus: 'approved'|'hidden'|'pending' }          approve or hide the homepage logo
//   { pricing: { discount, discountValue, note } }          free or a discount on all their charges from now on
//   { grant: 'year' | 'offering', note }                    give them another year, or one more offering, at no charge
export const PATCH = handler(async (req, { params }) => {
  await loadPartnerPrices();
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const { id } = await params;
  const b = await readJson(req);
  const p = (await q('SELECT * FROM partners WHERE id = $1', [id]))[0];
  if (!p) return fail('Partner not found', 404);
  const by = a.name || a.email || 'Staff';
  if (b.ownerEmail !== undefined) { // move this company to another member's account
    const email = String(b.ownerEmail || '').trim().toLowerCase();
    const m = (await q('SELECT id, name, email FROM members WHERE lower(email) = $1 AND archived_at IS NULL', [email]))[0];
    if (!m) return fail('No member has the email ' + email + '. Add them as a member first.');
    await q('UPDATE partners SET member_id = $2, updated_at = now() WHERE id = $1', [id, m.id]);
    return json({ ok: true, owner: { id: m.id, name: m.name, email: m.email } });
  }
  if (b.logoStatus !== undefined) {
    if (!['approved', 'hidden', 'pending'].includes(b.logoStatus)) return fail('Unknown logo status');
    await q('UPDATE partners SET logo_status = $1, updated_at = now() WHERE id = $2', [b.logoStatus, id]);
  } else if (b.pricing) {
    const d = cleanDiscount(b.pricing.discount, b.pricing.discountValue); if (d.error) return fail(d.error);
    await q(`UPDATE partners SET fee_discount_type = $2, fee_discount_value = $3, fee_note = $4, fee_set_by = $5, updated_at = now() WHERE id = $1`,
      [id, d.type, d.value, String(b.pricing.note || '').trim().slice(0, 300), d.type ? by : null]);
    // Made free while not active (never paid, or lapsed): activate it now for a year at no charge.
    if (d.type === 'free' && !(p.paid_until && new Date(p.paid_until) > new Date())) {
      const mm = p.member_id ? (await q('SELECT name, email FROM members WHERE id = $1', [p.member_id]))[0] || {} : {};
      await recordPartnerCharge({ partnerId: id, memberId: p.member_id, action: 'join', cents: 0, desc: 'TWA Industry Partner · ' + (p.company || '') + ' (complimentary, set by ' + by + ')',
        name: mm.name || p.contact_name || '', email: mm.email || p.email || '', meta: { by, discount: 'Complimentary (free)' } });
    }
  } else if (b.grant === 'year' || b.grant === 'offering') {
    const action = b.grant === 'year' ? 'renew' : 'offering';
    const { poolFor } = await import('../../../../../lib/partner-billing.js');
    const qt = quote(p, action, await poolFor(p));
    await recordPartnerCharge({ partnerId: p.id, memberId: p.member_id, action, cents: 0, name: p.contact_name || p.company, email: p.email,
      desc: qt.name + ' · ' + (p.company || '') + ' (complimentary, granted by staff)', meta: { by, fullCents: qt.full, note: String(b.note || '').trim().slice(0, 300) || null } });
  } else return fail('Nothing to change.');
  return json({ partner: (await loadPartners('id = $1', [id]))[0] });
});

// Staff: delete an Industry Partner and its offerings. Refused while a joint membership package (Admin → Pricing)
// or an event's payments (Edit event → Payments) still point at it, so nothing is left sending money nowhere.
// Past payments stay in Membership & billing; the member stays a member; their own Stripe account isn't touched.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const { id } = await params;
  const p = (await q('SELECT id, company FROM partners WHERE id = $1', [id]))[0];
  if (!p) return fail('Partner not found', 404);
  const name = p.company || 'This partner';
  const pricing = ((await q(`SELECT value FROM settings WHERE key = 'pricing'`))[0] || {}).value || {};
  const pk = (pricing.packages || []).filter((x) => x.partnerId === id).map((x) => x.name);
  if (pk.length) return fail(name + ' is the partner association for ' + pk.join(' and ') + '. Choose a different partner for ' + (pk.length > 1 ? 'those packages' : 'that package') + ' in Pricing first.', 409);
  const ev = await q(`SELECT title FROM events WHERE payee = $1 ORDER BY starts_on NULLS LAST`, ['partner:' + id]);
  if (ev.length) return fail(name + ' receives the payments for ' + ev.map((e) => e.title).join(', ') + '. Change who gets paid under Edit event → Payments first.', 409);
  await q('DELETE FROM partners WHERE id = $1', [id]); // offerings go with it (ON DELETE CASCADE)
  return json({ ok: true, deleted: id, by: a.name || a.email || 'Staff' });
});
