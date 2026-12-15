import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { getSetting, putSetting, deleteSetting, seal, unseal } from '../../../../lib/stripe.js';
import { PROVIDERS } from '../../../../lib/mailer.js';
export const dynamic = 'force-dynamic';
const isEmail = (s) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(s);
async function status() {
  const v = await getSetting('email');
  let key = '', unreadable = false;
  try { key = v && v.key ? unseal(v.key) : ''; } catch (e) { unreadable = true; }
  return {
    connected: !!(key && v.from), unreadable, provider: v && v.provider || '', from: v && v.from || '', fromName: v && v.fromName || '',
    replyTo: v && v.replyTo || '', keyEnd: key ? '…' + key.slice(-4) : '', lastTest: v && v.lastTest || null,
    providers: Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, { name: p.name, keyHint: p.keyHint }])),
  };
}
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json(await status());
});
// Body: { provider, apiKey?, from, fromName, replyTo } (a blank apiKey keeps the saved one)
export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin();
  if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req), old = (await getSetting('email')) || {};
  const provider = String(b.provider || '');
  if (!PROVIDERS[provider]) return fail('Choose an email service.');
  let key = String(b.apiKey || '').trim();
  if (!key && old.key && old.provider === provider) { try { key = unseal(old.key); } catch (e) { key = ''; } }
  if (!key) return fail('Paste the API key from ' + PROVIDERS[provider].name + '.');
  if (key.length > 300 || /\s/.test(key)) return fail('That API key doesn\'t look right. Copy it again.');
  const from = String(b.from || '').trim().toLowerCase(), replyTo = String(b.replyTo || '').trim().toLowerCase();
  if (!isEmail(from)) return fail('Enter the "from" email address (one on a domain you verified with ' + PROVIDERS[provider].name + ').');
  if (replyTo && !isEmail(replyTo)) return fail('The reply-to address doesn\'t look like an email address.');
  const fromName = String(b.fromName || '').trim().replace(/[<>"\r\n]/g, '').slice(0, 80);
  await putSetting('email', { provider, key: seal(key), from, fromName, replyTo, updatedBy: admin.email, lastTest: old.provider === provider ? old.lastTest || null : null }, admin.id);
  return json(await status());
});
export const DELETE = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  await deleteSetting('email');
  return json(await status());
});
