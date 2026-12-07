import { json, fail, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { sendMembershipSplit } from '../../../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';
// Staff: try sending a membership's partner share again (e.g. after the partner finished connecting Stripe).
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const r = await sendMembershipSplit(parseInt((await params).id, 10));
  if (!r) return fail('Nothing to send for this payment.', 400);
  if (r.error) return fail(r.error, 502);
  return json(r);
});
