import { staffFor } from '../../../../../lib/reg-demo.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { getConfig, saveConfig, codesFor, saveCodes } from '../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Staff: an event's registration setup (status, payments switch, currencies, ticket types, form fields, questions,
// attendee types, discount codes).
export const GET = handler(async (req, { params }) => {
  const key = (await params).key;
  if (!(await staffFor(key))) return fail('Not signed in', 401);
  const _k = key, cfg = await getConfig(key);
  if (!cfg) return fail('Event not found.', 404);
  return json({ config: cfg, codes: await codesFor(key) });
});
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const key = (await params).key;
  if (!(await staffFor(key))) return fail('Not signed in', 401);
  const _k = key, b = await readJson(req);
  const r = await saveConfig(key, b); if (r.error) return fail(r.error);
  const c = await saveCodes(key, b.codes); if (c.error) return fail(c.error);
  return json({ config: r.config, codes: c.codes });
});
