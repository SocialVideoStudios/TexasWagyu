import { q } from '../../../../lib/db.js';
import { currentMember, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { memberPartner } from '../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

// An Industry Partner's orders and claims: members who bought or claimed one of their offers in a TWA checkout
// (membership + Member Benefits cart). ?partner=<id> picks which of the member's companies.
export const GET = handler(async (req) => {
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  const p = await memberPartner(m.id, new URL(req.url).searchParams.get('partner'));
  if (!p) return json({ orders: [] });
  const rows = await q(`SELECT i.title, i.amount_cents, i.fee_cents, i.transfer_id, i.transfer_reversed, p.name, p.email, p.status, coalesce(p.paid_at, p.created_at) AS at
                        FROM payment_items i JOIN payments p ON p.id = i.payment_id
                        WHERE i.partner_id = $1 AND p.status IN ('paid', 'refunded') ORDER BY at DESC LIMIT 300`, [p.id]);
  return json({ partnerId: p.id, orders: rows.map((r) => ({ at: r.at, title: r.title, name: r.name, email: r.email, amount: r.amount_cents / 100,
    youGet: (r.amount_cents - r.fee_cents) / 100, sent: !!r.transfer_id && !r.transfer_reversed, refunded: r.status === 'refunded' || r.transfer_reversed })) });
});
