// "Forgot my password" for members.
// A reset link holds a random token; only its SHA-256 hash is stored, in the settings table as
// "pwr:<hash>" (the live database user can't add tables). Links work once and expire after an hour.
// When email isn't connected, the request is saved as "pwreq:<member id>" so staff can send the
// member's invitation link instead (Admin → Settings → Email).
import { headers } from 'next/headers';
import { q, token } from './db.js';
import { sha256 } from './auth.js';
import { mailConfig, sendMail, layout } from './mailer.js';

const HOUR = 3600 * 1000;
const hits = new Map();
function tooMany(key, max, windowMs) {
  const now = Date.now(), h = hits.get(key);
  if (!h || now - h.start > windowMs) { hits.set(key, { start: now, n: 1 }); if (hits.size > 5000) hits.clear(); return false; }
  h.n++;
  return h.n > max;
}

// Links only ever point at TWA's own sites, whatever Host header a request claims.
export async function siteOrigin() {
  const h = await headers();
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim().toLowerCase();
  const ok = /^(www\.)?wagyunational\.com$/.test(host) || /^[a-z0-9-]+\.herdyardsite\.com$/.test(host) || /^localhost(:\d+)?$/.test(host);
  if (!ok) return 'https://wagyunational.com';
  return (host.startsWith('localhost') ? 'http://' : 'https://') + host;
}

async function clientIp() {
  return ((await headers()).get('x-forwarded-for') || '').split(',')[0].trim();
}

// Returns { sent: true } when email is connected, { sent: false } when the office was asked instead.
// Never says whether the email belongs to a member.
export async function requestReset(emailIn) {
  const email = String(emailIn || '').trim().toLowerCase().slice(0, 200);
  const cfg = await mailConfig();
  const out = { sent: !!cfg };
  if (!/^\S+@\S+\.\S+$/.test(email)) return out;
  if (tooMany('e:' + email, 3, 15 * 60 * 1000) || tooMany('i:' + (await clientIp()), 20, HOUR)) return out;

  await q(`DELETE FROM settings WHERE key LIKE 'pwr:%' AND (value->>'exp')::bigint < $1`, [Date.now()]);
  const rows = await q('SELECT id, name, company, email FROM members WHERE lower(email) = $1 ORDER BY activated_at DESC NULLS LAST, id LIMIT 5', [email]);
  if (!rows.length) return out;

  if (!cfg) {
    for (const m of rows) {
      await q(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        ['pwreq:' + m.id, JSON.stringify({ member: m.id, email: m.email, at: new Date().toISOString() })]);
    }
    return out;
  }

  const origin = await siteOrigin(), links = [];
  for (const m of rows) {
    const t = token(32);
    await q(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())`, ['pwr:' + sha256(t), JSON.stringify({ member: m.id, exp: Date.now() + HOUR })]);
    links.push({ label: 'Set a new password', url: origin + '/reset-password.html?reset=' + encodeURIComponent(t), note: rows.length > 1 ? (m.company || m.name || 'Membership') : '' });
  }
  const first = (rows[0].name || '').trim().split(/\s+/)[0];
  const mail = layout({
    heading: 'Reset your TWA password',
    intro: (first ? 'Hi ' + first + ', w' : 'W') + 'e got a request to reset the password for your Texas Wagyu Association member login. ' +
      (rows.length > 1 ? 'This email address is on more than one membership, so there\'s a link for each.' : 'Click below to choose a new one.'),
    links,
    outro: 'This link works once and expires in 1 hour. If you didn\'t ask for this, you can ignore this email and your password won\'t change.',
  });
  try { await sendMail({ to: rows[0].email, subject: 'Reset your TWA password', html: mail.html, text: mail.text }, cfg); }
  catch (e) { console.error('[pwreset] send failed:', e.message); out.error = true; }
  return out;
}

// Looks up a reset token. Returns the member row or null.
export async function memberForToken(t) {
  t = String(t || '');
  if (t.length < 20) return null;
  const r = (await q('SELECT value FROM settings WHERE key = $1', ['pwr:' + sha256(t)]))[0];
  if (!r || !r.value || !(r.value.exp > Date.now())) return null;
  return (await q('SELECT * FROM members WHERE id = $1', [r.value.member]))[0] || null;
}

// After a successful reset: every link for this member stops working, other sign-ins end, the office request clears.
export async function finishReset(memberId) {
  await q(`DELETE FROM settings WHERE key LIKE 'pwr:%' AND (value->>'member')::int = $1`, [memberId]);
  await q(`DELETE FROM settings WHERE key = $1`, ['pwreq:' + memberId]);
  await q(`DELETE FROM sessions WHERE kind = 'member' AND subject_id = $1`, [memberId]);
}
