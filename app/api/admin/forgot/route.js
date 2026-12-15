import { json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { requestReset } from '../../../../lib/pwreset.js';
export const dynamic = 'force-dynamic';
// Staff "Forgot my password": emails a reset link if the address has a staff account. The answer is the same either way.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const started = Date.now();
  const r = await requestReset(b.email, 'admin');
  const wait = 700 - (Date.now() - started); // similar timing whether or not the email is known
  if (wait > 0) await new Promise((x) => setTimeout(x, wait));
  return json({ ok: true, sent: r.sent });
});
