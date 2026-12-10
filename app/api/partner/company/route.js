import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { newPartnerCompany } from '../../../../lib/partner-billing.js';
export const dynamic = 'force-dynamic';

// A member adds an Industry Partner company: free. It isn't active (no logo, no live offers) until they pay the
// yearly fee, which is asked for when they add the company's first offering (or TWA staff make it free).
// One member can own several companies (e.g. a ranch, an equipment business and a consulting firm).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember();
  if (!m) return fail('Please sign in first.', 401);
  const b = await readJson(req);
  const company = String(b.company || '').trim().slice(0, 200);
  if (company.length < 2) return fail('Enter the company name.');
  const n = (await q('SELECT count(*)::int AS n FROM partners WHERE member_id = $1', [m.id]))[0].n;
  if (n >= 12) return fail('You already have ' + n + ' partner companies. Contact TWA to add more.');
  if ((await q('SELECT 1 FROM partners WHERE member_id = $1 AND lower(company) = lower($2)', [m.id, company])).length) return fail(company + ' is already one of your companies.');
  const p = await newPartnerCompany(m, company);
  return json({ partnerId: p.id });
});
