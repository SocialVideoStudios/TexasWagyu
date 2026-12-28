import { headers } from 'next/headers';
import { json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { membershipPlans } from '../../../../lib/pricing.js';
import { cleanApplication, saveApplication } from '../../../../lib/awa.js';
export const dynamic = 'force-dynamic';
const hits = new Map();
// The AuWA application filled in with the joint TWA + AuWA membership, saved before payment.
// Nothing is sent to AuWA until its share is paid (lib/awa.js onJointPaid).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  if (b.website) return json({ id: 'ok' }); // honeypot
  const ip = ((await headers()).get('x-forwarded-for') || '').split(',')[0].trim();
  const now = Date.now(), h = hits.get(ip);
  if (h && now - h.start < 3600e3) { if (++h.n > 12) return fail('Too many applications from here. Please try again later.', 429); } else { hits.set(ip, { start: now, n: 1 }); if (hits.size > 5000) hits.clear(); }
  const plan = (await membershipPlans())[b.plan];
  if (!plan || plan.kind !== 'package' || !plan.partnerId) return fail('Please choose the joint TWA + AuWA membership.');
  const r = cleanApplication(b);
  if (r.error) return json({ error: r.error, field: r.field }, 400);
  const v = await saveApplication(r.app, { plan: b.plan, package: plan.name });
  return json({ id: v.id });
});
