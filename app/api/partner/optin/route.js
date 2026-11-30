import { q, token } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { loadPartners } from '../../../../lib/partners.js';
export const dynamic = 'force-dynamic';
// Become an Industry Partner. PREVIEW: no payment is taken until Stripe is connected.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Sign in to become an Industry Partner.', 401);
  const exists = (await q('SELECT id FROM partners WHERE member_id = $1', [m.id]))[0];
  if (!exists) {
    await q(`INSERT INTO partners (id, member_id, company, contact_name, email, paid_at, paid_until) VALUES ($1,$2,$3,$4,$5, now(), now() + interval '1 year')`,
      ['partner-' + token(9), m.id, m.company || '', m.name || '', m.email || '']);
  }
  return json({ partner: (await loadPartners('member_id = $1', [m.id]))[0] });
});
