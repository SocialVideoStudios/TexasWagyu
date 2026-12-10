import { loadPartnerPrices } from '../../../../lib/partner-billing.js';
import { q, token } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { loadPartners, offeringFromClient, CONTENT_FIELDS } from '../../../../lib/partners.js';
import { memberPartner } from '../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

// One member can have several partner companies. ?partner=<id> picks which one to show (default: their first).
async function mine(memberId, partnerId) { const p = await memberPartner(memberId, partnerId); return p ? (await loadPartners('id = $1', [p.id]))[0] : null; }
async function list(memberId) { return (await q(`SELECT id, company, paid_until FROM partners WHERE member_id = $1 ORDER BY (paid_until IS NULL), created_at, id`, [memberId]))
  .map((r) => ({ id: r.id, company: r.company || 'Company name not entered', active: !!(r.paid_until && new Date(r.paid_until) > new Date()), paidUntil: r.paid_until ? new Date(r.paid_until).toISOString() : '' })); }

export const GET = handler(async (req) => {
  await loadPartnerPrices();
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const sel = new URL(req.url).searchParams.get('partner');
  return json({ member: { id: m.id, name: m.name, company: m.company, email: m.email }, partner: await mine(m.id, sel), partners: await list(m.id) });
});

// Save the partner's company details and offerings. Payment dates and approvals can't be set here.
export const PUT = handler(async (req) => {
  await loadPartnerPrices();
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const b = await readJson(req);
  const p = await memberPartner(m.id, b.id);
  if (!p) return fail('Become an Industry Partner first.', 404);
  const s = (v, n = 300) => String(v ?? '').trim().slice(0, n);
  let logo = p.logo, logoStatus = p.logo_status;
  if (typeof b.logo === 'string' && !b.logo.startsWith('/api/logo/')) {
    if (b.logo === '') { logo = ''; logoStatus = ''; }
    else if (/^data:image\/(png|jpeg|webp|gif);base64,/.test(b.logo) && b.logo.length < 700000) { logo = b.logo; logoStatus = 'pending'; }
    else return fail('That logo could not be saved. Try a PNG or JPG under 500 KB.');
  }
  const ein = s(b.ein, 10);
  if (ein && !/^\d{2}-\d{7}$/.test(ein)) return fail('Enter a 9-digit EIN, like 12-3456789.');
  // "Other" with a typed name adds it to the category list (tidied, and matched to an existing one if it's a near-miss).
  const { resolveCategory } = await import('../../../../lib/categories.js');
  const cat = await resolveCategory(s(b.category, 80), s(b.categoryOther, 60));
  if (cat.error) return fail(cat.error);
  b.category = cat.category;
  await q(`UPDATE partners SET company=$1, ein=$2, website=$3, category=$4, contact_name=$5, email=$6, phone=$7, description=$8, logo=$9, logo_status=$10, updated_at=now() WHERE id=$11`,
    [s(b.company, 200), ein, s(b.website, 300), s(b.category, 80), s(b.contactName, 120), s(b.email, 200), s(b.phone, 40), s(b.description, 2000), logo, logoStatus, p.id]);
  // Sync offerings
  const existing = await q('SELECT * FROM offerings WHERE partner_id = $1', [p.id]);
  const incoming = Array.isArray(b.offerings) ? b.offerings.slice(0, 50) : [];
  const active = !!(p.paid_until && new Date(p.paid_until) > new Date());
  if (!active && incoming.length > existing.length) return fail('Activate ' + (p.company || 'this company') + ' before adding an offering.', 402);
  // Offerings share the member's pool of paid slots across their companies (a free company has its own).
  const { poolFor } = await import('../../../../lib/partner-billing.js');
  const pool = await poolFor(p), added = Math.max(0, incoming.length - existing.length);
  const allowed = pool.shared ? pool.slots - pool.used : Math.max(1, p.offering_slots || 1) - existing.length;
  if (added > Math.max(0, allowed)) return fail('Pay for another offering before adding it.', 402);
  const keep = new Set();
  for (const o of incoming) {
    const v = offeringFromClient(o);
    const wanted = o.status === 'pending' ? 'pending' : 'draft';
    const cur = existing.find((e) => e.id === o.id);
    if (cur) {
      keep.add(cur.id);
      const changed = CONTENT_FIELDS.some((k) => String(cur[k]) !== String(v[k]));
      // Live offerings stay live unless their content changes; any change goes back to review.
      let status = cur.status;
      if (changed) status = wanted;
      else if ((cur.status === 'draft' || cur.status === 'hidden') && wanted === 'pending') status = 'pending';
      const submitted = status === 'pending' && cur.status !== 'pending' ? new Date() : cur.submitted_at;
      await q(`UPDATE offerings SET title=$1, description=$2, link=$3, has_discount=$4, discount_type=$5, discount_value=$6, code=$7, redeem=$8, est_savings=$9, expires=$10,
               status=$11, submitted_at=$12, updated_at=now() WHERE id=$13`,
        [v.title, v.description, v.link, v.has_discount, v.discount_type, v.discount_value, v.code, v.redeem, v.est_savings, v.expires, status, submitted, cur.id]);
      await q('UPDATE offerings SET price=$1, price_period=$2, after_type=$3, after_value=$4, redeem_methods=$6, call_phone=$7, redeem_note=$8 WHERE id=$5', [v.price, v.price_period, v.after_type, v.after_value, cur.id, v.redeem_methods, v.call_phone, v.redeem_note]);
    } else {
      const id = 'offer-' + token(9);
      keep.add(id);
      await q(`INSERT INTO offerings (id, partner_id, title, description, link, has_discount, discount_type, discount_value, code, redeem, est_savings, expires, status, submitted_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [id, p.id, v.title, v.description, v.link, v.has_discount, v.discount_type, v.discount_value, v.code, v.redeem, v.est_savings, v.expires, wanted, wanted === 'pending' ? new Date() : null]);
      await q('UPDATE offerings SET price=$1, price_period=$2, after_type=$3, after_value=$4, redeem_methods=$6, call_phone=$7, redeem_note=$8 WHERE id=$5', [v.price, v.price_period, v.after_type, v.after_value, id, v.redeem_methods, v.call_phone, v.redeem_note]);
    }
  }
  const gone = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
  if (gone.length) await q('DELETE FROM offerings WHERE id = ANY($1)', [gone]);
  return json({ partner: await mine(m.id, p.id), partners: await list(m.id), category: cat });
});
