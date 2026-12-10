import { json, fail, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { ensureDemo, resetDemo } from '../../../../lib/reg-demo.js';
export const dynamic = 'force-dynamic';
let last = 0;
// Put the practice event back to its sample data (registration-portal.html).
export const POST = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (Date.now() - last < 5000) return fail('Just reset. Try again in a few seconds.', 429);
  last = Date.now();
  await ensureDemo(); await resetDemo();
  return json({ ok: true });
});
