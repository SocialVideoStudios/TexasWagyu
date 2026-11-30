// Staff and member sessions. Passwords are hashed with scrypt; session tokens are
// random and only their SHA-256 hash is stored. Cookies are HTTP-only.
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { q, token } from './db.js';

// One-time code that lets the first staff account be created.
// Only the hash is stored here; the code itself was given to TWA directly.
export const SETUP_CODE_HASH = 'ffcbf16dc81cc8f8cbf5a37bb8f9bde9a5bb3fa1bab9a0da1fc5c3580f6f0eae';

const COOKIE = { admin: 'twa_admin', member: 'twa_member' };
const DAYS = { admin: 7, member: 60 };

export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const key = scryptSync(String(pw), salt, 64);
  return 'scrypt$' + salt.toString('base64') + '$' + key.toString('base64');
}
export function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored).split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const want = Buffer.from(k, 'base64');
  const got = scryptSync(String(pw), Buffer.from(s, 'base64'), want.length);
  return timingSafeEqual(want, got);
}

export async function startSession(kind, subjectId) {
  const t = token(32);
  const expires = new Date(Date.now() + DAYS[kind] * 864e5);
  await q('INSERT INTO sessions (token_hash, kind, subject_id, expires_at) VALUES ($1,$2,$3,$4)', [sha256(t), kind, subjectId, expires]);
  const jar = await cookies();
  jar.set(COOKIE[kind], t, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires });
}

export async function endSession(kind) {
  const jar = await cookies();
  const t = jar.get(COOKIE[kind])?.value;
  if (t) await q('DELETE FROM sessions WHERE token_hash = $1', [sha256(t)]);
  jar.delete(COOKIE[kind]);
}

async function sessionSubject(kind) {
  const jar = await cookies();
  const t = jar.get(COOKIE[kind])?.value;
  if (!t) return null;
  const rows = await q('SELECT subject_id FROM sessions WHERE token_hash = $1 AND kind = $2 AND expires_at > now()', [sha256(t), kind]);
  return rows[0]?.subject_id ?? null;
}

export async function currentAdmin() {
  const id = await sessionSubject('admin');
  if (id == null) return null;
  return (await q('SELECT id, email, name FROM admins WHERE id = $1', [id]))[0] || null;
}
export async function currentMember() {
  const id = await sessionSubject('member');
  if (id == null) return null;
  return (await q('SELECT * FROM members WHERE id = $1', [id]))[0] || null;
}

// Requests that change data must come from this site (basic cross-site protection).
export async function sameOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === h.get('host'); } catch { return false; }
}

export const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
export const fail = (message, status = 400) => json({ error: message }, status);

export async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}
