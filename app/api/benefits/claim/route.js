import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// A signed-in active member claims Industry Partner offers (no charge). Each claim shows in the partner's
// Orders & claims with the member's name and email. Priced offers are bought with /api/pay/offer instead.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Please log in to claim member offers.', 401);
  if (!['Active', 'Check status'].includes(m.status)) return fail('Member offers are for active TWA members. Renew your membership to claim them.', 403);
  const b = await readJson(req);
  const ids = [...new Set((Array.isArray(b.offers) ? b.offers : []).map((x) => String(x).slice(0, 80)))].slice(0, 30);
  if (!ids.length) return fail('Choose at least one offer.');
  const today = new Date().toISOString().slice(0, 10);
  const rows = await q(`SELECT o.*, p.company FROM offerings o JOIN partners p ON p.id = o.partner_id
                        WHERE o.id = ANY($1) AND o.status = 'approved' AND p.paid_until > now()`, [ids]);
  const already = new Set((await q(`SELECT i.offering_id FROM payment_items i JOIN payments p ON p.id = i.payment_id
                                    WHERE p.kind = 'claim' AND p.meta->>'memberId' = $1 AND i.offering_id = ANY($2)`, [String(m.id), ids])).map((r) => r.offering_id));
  const claim = rows.filter((r) => !(r.expires && r.expires < today) && !already.has(r.id)
    && !((Number(String(r.price || '').replace(/[$,]/g, '')) || 0) > 0 && (r.price_period || 'once') === 'once'));
  if (claim.length) {
    const pay = (await q(`INSERT INTO payments (kind, ref, description, name, email, amount_cents, mode, meta, status, paid_at)
        VALUES ('claim', $1, $2, $3, $4, 0, 'live', $5, 'paid', now()) RETURNING id`,
      ['CLAIM-' + m.id, 'Member offer claim: ' + claim.map((r) => (r.company ? r.company + ' · ' : '') + r.title).join(', ').slice(0, 400), m.name || '', m.email || '', JSON.stringify({ memberId: String(m.id), offers: claim.map((r) => r.id) })]))[0];
    for (const r of claim) await q(`INSERT INTO payment_items (payment_id, offering_id, partner_id, partner_name, title, amount_cents, fee_cents) VALUES ($1,$2,$3,$4,$5,0,0)`, [pay.id, r.id, r.partner_id, r.company || '', r.title]);
  }
  return json({ ok: true, claimed: claim.map((r) => r.id), alreadyClaimed: [...already] });
});
