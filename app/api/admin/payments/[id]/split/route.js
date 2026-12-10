import { json, fail, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { sendMembershipSplit, sendItemTransfers } from '../../../../../../lib/payouts.js';
export const dynamic = 'force-dynamic';
// Staff: try sending a payment's partner money again (e.g. after the partner finished connecting Stripe):
// a joint package's share and any partner offers bought in the same checkout.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = parseInt((await params).id, 10);
  const r = await sendMembershipSplit(id), items = await sendItemTransfers(id);
  if (!r && !items.length) return fail('Nothing to send for this payment.', 400);
  const errs = [r && r.error].concat(items.filter((x) => x.error).map((x) => x.error)).filter(Boolean);
  if (errs.length) return fail(errs[0], 502);
  return json({ split: r, items });
});
