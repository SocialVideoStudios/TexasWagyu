import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { loadPartners } from '../../../../lib/partners.js';
export const dynamic = 'force-dynamic';
// Renew for another year. PREVIEW: no payment is taken until Stripe is connected.
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Not signed in', 401);
  await q(`UPDATE partners SET paid_until = greatest(coalesce(paid_until, now()), now()) + interval '1 year', updated_at = now() WHERE member_id = $1`, [m.id]);
  return json({ partner: (await loadPartners('member_id = $1', [m.id]))[0] || null });
});
