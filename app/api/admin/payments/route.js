import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { payOut } from '../../../../lib/payments.js';
export const dynamic = 'force-dynamic';

// Staff: every payment started through Stripe, newest first.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q('SELECT * FROM payments ORDER BY created_at DESC LIMIT 5000');
  // Partner offers bought or claimed in the same checkout, with whether each partner was paid.
  const items = rows.length ? await q('SELECT * FROM payment_items WHERE payment_id = ANY($1) ORDER BY id', [rows.map((r) => r.id)]) : [];
  return json({ payments: rows.map((r) => Object.assign(payOut(r), { items: items.filter((i) => i.payment_id === r.id).map((i) => ({ title: i.title, partner: i.partner_name, amount: i.amount_cents / 100,
    twaShare: i.fee_cents / 100, sent: !!i.transfer_id, reversed: i.transfer_reversed, error: i.transfer_error || null })) })) });
});
