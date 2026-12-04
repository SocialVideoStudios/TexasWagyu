import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { payOut } from '../../../../lib/payments.js';
export const dynamic = 'force-dynamic';

// Staff: every payment started through Stripe, newest first.
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q('SELECT * FROM payments ORDER BY created_at DESC LIMIT 5000');
  return json({ payments: rows.map(payOut) });
});
