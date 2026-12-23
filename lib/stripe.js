// Stripe connection, entered by staff in Admin → Settings. Keys are encrypted before they're saved.
// The site talks to Stripe's REST API directly (no SDK) and only uses Checkout, so card details never touch this site.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { q } from './db.js';

const API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

// The settings encryption key, in order of preference:
//  1. TWA_SECRET, if the host sets one;
//  2. a random key kept in the database (settings row "_enc"), created the first time it's needed. It survives the
//     database address changing, which is what made the saved Stripe keys unreadable in December 2026;
//  3. (older) a key derived from DATABASE_URL, still tried when unlocking so nothing saved earlier is lost.
// Whatever unlocks a value, stripeConfig re-saves it with the preferred key.
function keyFrom(base) { return createHash('sha256').update('twa-settings:' + base).digest(); }
let MASTER = null;
async function loadMaster() {
  if (MASTER || process.env.TWA_SECRET) return;
  try {
    let r = await q(`SELECT value FROM settings WHERE key = '_enc'`);
    if (!r[0]) { await q(`INSERT INTO settings (key, value, updated_at) VALUES ('_enc', $1, now()) ON CONFLICT (key) DO NOTHING`, [JSON.stringify({ k: randomBytes(32).toString('base64') })]); r = await q(`SELECT value FROM settings WHERE key = '_enc'`); }
    const k = r[0] && r[0].value && r[0].value.k; if (k) MASTER = Buffer.from(k, 'base64');
  } catch (e) { /* fall back to the older key */ }
}
function keyBytes() {
  if (process.env.TWA_SECRET) return keyFrom(process.env.TWA_SECRET);
  if (MASTER) return MASTER;
  if (!process.env.DATABASE_URL) throw new Error('Database not configured');
  return keyFrom(process.env.DATABASE_URL);
}
function allKeys() {
  const ks = [keyBytes()];
  if (MASTER && !ks.some((k) => k.equals(MASTER))) ks.push(MASTER);
  if (process.env.DATABASE_URL) { const u = keyFrom(process.env.DATABASE_URL); if (!ks.some((k) => k.equals(u))) ks.push(u); }
  return ks;
}
export function seal(text) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyBytes(), iv);
  const enc = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return 'v1.' + iv.toString('base64') + '.' + c.getAuthTag().toString('base64') + '.' + enc.toString('base64');
}
let usedFallback = false;
export function unseal(box) {
  if (!box) return '';
  const [v, iv, tag, enc] = String(box).split('.');
  if (v !== 'v1') return '';
  let last;
  for (const [i, k] of allKeys().entries()) {
    try {
      const d = createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64'));
      d.setAuthTag(Buffer.from(tag, 'base64'));
      const out = Buffer.concat([d.update(Buffer.from(enc, 'base64')), d.final()]).toString('utf8');
      if (i > 0) usedFallback = true;
      return out;
    } catch (e) { last = e; }
  }
  throw last;
}

export async function getSetting(key) {
  if (key !== '_enc') await loadMaster();
  const r = await q('SELECT value FROM settings WHERE key = $1', [key]);
  return r[0] ? r[0].value : null;
}
export async function putSetting(key, value, adminId) {
  await q(`INSERT INTO settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, now())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [key, JSON.stringify(value), adminId || null]);
}
export async function deleteSetting(key) { await q('DELETE FROM settings WHERE key = $1', [key]); }

// Returns { publishable, secret, webhook, mode, account } or null when Stripe isn't connected.
export async function stripeConfig() {
  const v = await getSetting('stripe');
  if (!v || !v.secret) return null;
  let secret = '', webhook = '', connectWebhook = '';
  try { secret = unseal(v.secret); webhook = unseal(v.webhook); connectWebhook = v.connectWebhook ? unseal(v.connectWebhook) : ''; } catch (e) { return null; }
  if (!secret) return null;
  if (usedFallback) { // unlocked with an older key: re-save with the preferred one (best effort)
    usedFallback = false;
    try { await putSetting('stripe', Object.assign({}, v, { secret: seal(secret), webhook: webhook ? seal(webhook) : v.webhook, connectWebhook: connectWebhook ? seal(connectWebhook) : v.connectWebhook })); } catch (e) {}
  }
  return { publishable: v.publishable || '', secret, webhook, connectWebhook, mode: v.mode || (secret.includes('_live_') ? 'live' : 'test'), account: v.account || null };
}

// Stripe expects form encoding with bracketed keys for nested values.
function form(obj, prefix, out) {
  out = out || [];
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null) continue;
    const key = prefix ? prefix + '[' + k + ']' : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out;
}
export async function stripeApi(secret, method, path, params, account) {
  const body = params && method !== 'GET' ? form(params).join('&') : undefined;
  const url = API + '/v1/' + path + (params && method === 'GET' ? '?' + form(params).join('&') : '');
  const r = await fetch(url, { method, body, signal: AbortSignal.timeout(20000), headers: Object.assign({ Authorization: 'Bearer ' + secret, 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2024-06-20' }, account ? { 'Stripe-Account': account } : {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || 'Stripe returned an error.'); e.status = r.status; e.stripe = true; throw e; }
  return j;
}

// Checks the Stripe-Signature header (t=…, v1=…) against the webhook signing secret.
export function verifySignature(raw, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(String(header).split(',').map((p) => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1)]; }).filter((x) => x[0] === 't'));
  const t = Number(parts.t);
  const sigs = String(header).split(',').filter((p) => p.trim().startsWith('v1=')).map((p) => p.trim().slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const want = Buffer.from(createHmac('sha256', secret).update(t + '.' + raw).digest('hex'));
  return sigs.some((s) => { const got = Buffer.from(s); return got.length === want.length && timingSafeEqual(got, want); });
}

// Membership prices, kept on the server so the browser can't set its own. Must match twa-join.js.
// Membership prices now live in lib/pricing.js (Admin → Pricing).
export const PARTNER_FEE = 1000;
