import { randomBytes } from 'node:crypto';
import { q } from '../../../../lib/db.js';
import { currentMember, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { ownProfile } from '../../../../lib/member-profile.js';
import { locate } from '../../../../lib/members.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => { const m = await currentMember(); return m ? json(ownProfile(m)) : fail('Not signed in', 401); });

const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
// The member saves their own profile (dashboard → Profile & ranch contacts).
export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const m = await currentMember(); if (!m) return fail('Please sign in.', 401);
  const b = await readJson(req);
  const v = { company: S(b.company, 200), name: S(b.name, 160), email: S(b.email, 200).toLowerCase(), website: S(b.website, 300), city: S(b.city, 100), state: S(b.state, 40),
    address1: S(b.address1, 200), zip: S(b.zip, 10), about: S(b.about, 2000) };
  if (!v.name && !v.company) return fail('Enter your name or your ranch or business name.');
  if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail('Enter a valid email address. It\'s also what you sign in with.');
  if (v.website && !/^https?:\/\//i.test(v.website)) v.website = 'https://' + v.website;
  if (v.website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v.website)) return fail('That website address doesn\'t look right.');
  if (v.zip && !/^[A-Za-z0-9 -]{3,10}$/.test(v.zip)) return fail('That ZIP or postal code doesn\'t look right.');
  if (v.email !== String(m.email || '').toLowerCase()) {
    const dup = (await q('SELECT 1 FROM members WHERE lower(email) = $1 AND id <> $2 AND archived_at IS NULL LIMIT 1', [v.email, m.id]))[0];
    if (dup) return fail('Another member account already uses that email. Contact TWA if you need help.', 409);
  }
  const contacts = (Array.isArray(b.contacts) ? b.contacts : []).slice(0, 10).map((c) => ({ name: S(c.name, 120), role: S(c.role, 40), email: S(c.email, 200) })).filter((c) => c.name || c.email);
  if (contacts.some((c) => c.email && !/^\S+@\S+\.\S+$/.test(c.email))) return fail('One of the contact emails doesn\'t look right.');
  // Photo: '' removes it, a data:image URL (resized in the browser) replaces it, anything else keeps it.
  let photo = m.photo, key = m.photo_key;
  if (b.photo === '') { photo = null; key = null; }
  else if (typeof b.photo === 'string' && b.photo.startsWith('data:')) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo) || b.photo.length > 900000) return fail('That photo couldn\'t be saved. Try a JPG or PNG.');
    photo = b.photo; key = randomBytes(12).toString('base64url');
  }
  let lat = m.lat, lng = m.lng;
  if (v.zip !== (m.zip || '') || v.city.toLowerCase() !== String(m.city || '').toLowerCase() || v.state.toUpperCase() !== String(m.state || '').toUpperCase()) {
    const loc = await locate(v.zip, v.city, v.state.toUpperCase(), m.id); lat = loc ? loc.lat : null; lng = loc ? loc.lng : null;
  }
  const r = (await q(`UPDATE members SET company=$2, name=$3, email=$4, website=$5, city=$6, state=$7, address1=$8, zip=$9, about=$10, photo=$11, photo_key=$12, contacts=$13,
      directory_listed=$14, directory_profile=$15, directory_contact=$16, lat=$17, lng=$18, updated_at=now() WHERE id=$1 RETURNING *`,
    [m.id, v.company, v.name, v.email, v.website, v.city, v.state, v.address1, v.zip, v.about, photo, key, JSON.stringify(contacts), b.directoryListed !== false, !!b.directoryProfile, !!b.directoryContact, lat, lng]))[0];
  return json(ownProfile(r));
});
