import { headers } from 'next/headers';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { getSetting, putSetting, deleteSetting, seal, unseal, stripeApi } from '../../../../lib/stripe.js';
export const dynamic = 'force-dynamic';

async function origin() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || '';
  const proto = (h.get('x-forwarded-proto') || 'https').split(',')[0];
  return host ? proto + '://' + host : '';
}
const last4 = (s) => (s ? '…' + String(s).slice(-4) : '');

async function status() {
  const v = await getSetting('stripe');
  let secret = '', webhook = '';
  let unreadable = false;
  try { secret = v ? unseal(v.secret) : ''; webhook = v ? unseal(v.webhook) : ''; } catch (e) { secret = ''; unreadable = !!(v && v.secret); }
  return {
    connected: !!secret, unreadable, mode: v && v.mode || null, publishableKey: v && v.publishable || '', secretKey: last4(secret),
    webhookSet: !!webhook, connectWebhookSet: !!(v && v.connectWebhook), account: v && v.account || null, connectedAt: v && v.connectedAt || null,
    webhookUrl: (await origin()) + '/api/stripe/webhook',
  };
}

// Account details Stripe returns for the key (restricted keys may not be able to read the account).
async function checkKey(secret) {
  try {
    const a = await stripeApi(secret, 'GET', 'account');
    return { id: a.id, name: (a.settings && a.settings.dashboard && a.settings.dashboard.display_name) || (a.business_profile && a.business_profile.name) || a.email || a.id, country: a.country || '', charges: !!a.charges_enabled };
  } catch (e) {
    if (e.status === 401) throw new Error('Stripe didn\'t accept that secret key. Copy it again from Stripe → Developers → API keys.');
    await stripeApi(secret, 'GET', 'balance'); // works for restricted keys that can't read the account
    return { id: '', name: 'Connected (restricted key)', country: '', charges: true };
  }
}

export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json(await status());
});

// Save or update the keys. Body: { publishableKey, secretKey?, webhookSecret? } (blank secret fields keep the saved ones).
export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin();
  if (!admin) return fail('Not signed in', 401);
  const b = await readJson(req);
  const old = (await getSetting('stripe')) || {};
  const pk = String(b.publishableKey || '').trim();
  let sk = String(b.secretKey || '').trim(), wh = String(b.webhookSecret || '').trim();
  if (!sk && old.secret) { try { sk = unseal(old.secret); } catch (e) { sk = ''; } }
  if (!wh && old.webhook) { try { wh = unseal(old.webhook); } catch (e) { wh = ''; } }
  let cw = String(b.connectWebhookSecret || '').trim();
  if (!cw && old.connectWebhook) { try { cw = unseal(old.connectWebhook); } catch (e) { cw = ''; } }
  if (cw && !/^whsec_[A-Za-z0-9]+$/.test(cw)) return fail('The Connect webhook signing secret should start with whsec_.');
  if (!/^pk_(test|live)_[A-Za-z0-9]+$/.test(pk)) return fail('The publishable key should start with pk_live_ or pk_test_.');
  if (!/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/.test(sk)) return fail('The secret key should start with sk_live_, sk_test_, rk_live_ or rk_test_.');
  if (wh && !/^whsec_[A-Za-z0-9]+$/.test(wh)) return fail('The webhook signing secret should start with whsec_.');
  const mode = pk.includes('_live_') ? 'live' : 'test';
  if (!sk.includes('_' + mode + '_')) return fail('The publishable and secret keys are from different modes (one live, one test).');
  let account;
  try { account = await checkKey(sk); } catch (e) { return fail(e.message || 'Couldn\'t reach Stripe with that key.'); }
  await putSetting('stripe', { publishable: pk, secret: seal(sk), webhook: wh ? seal(wh) : '', connectWebhook: cw ? seal(cw) : '', mode, account, connectedAt: old.connectedAt || new Date().toISOString(), updatedBy: admin.email }, admin.id);
  return json(await status());
});

export const DELETE = handler(async () => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  await deleteSetting('stripe');
  return json(await status());
});
