import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { getSetting, putSetting } from '../../../../../lib/stripe.js';
import { sendMail, layout } from '../../../../../lib/mailer.js';
export const dynamic = 'force-dynamic';
// Sends a test email to the signed-in staff member (or an address they type).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin();
  if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req);
  const to = String(b.to || admin.email || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(to)) return fail('Enter an email address to send the test to.');
  const mail = layout({ heading: 'Email is working', intro: 'This is a test from the TWA website. Password reset emails will look like this and come from the same address.', links: [], outro: 'Sent by ' + (admin.name || admin.email) + ' from Admin → Settings → Email.' });
  try { await sendMail({ to, subject: 'TWA website: test email', html: mail.html, text: mail.text }); }
  catch (e) { return fail(e.message, 400); }
  const v = await getSetting('email');
  if (v) await putSetting('email', Object.assign({}, v, { lastTest: { at: new Date().toISOString(), to } }), admin.id);
  return json({ ok: true, to });
});
