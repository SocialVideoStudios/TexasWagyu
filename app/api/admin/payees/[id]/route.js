import { q } from '../../../../../lib/db.js';
import { json, fail, sameOrigin, currentAdmin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Staff: remove a payout account (only if no event is set to pay out to it). Their Stripe account itself isn't touched.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = parseInt((await params).id, 10);
  const used = (await q(`SELECT title FROM events WHERE payee = $1`, ['payee:' + id])).map((r) => r.title);
  if (used.length) return fail('These events pay out to this account: ' + used.join(', ') + '. Change them first.', 409);
  await q('DELETE FROM payees WHERE id = $1', [id]);
  return json({ ok: true });
});
