import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { loadPartners } from '../../../../lib/partners.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json({ partners: await loadPartners() });
});
