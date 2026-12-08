import { q } from './db.js';
// Shapes a members row for the admin page (same field names the page already uses).
export function adminMember(r) {
  return {
    id: r.id, name: r.name, company: r.company, address1: r.address1, address2: r.address2, city: r.city, state: r.state, zip: r.zip,
    email: r.email, phone: r.phone, status: r.status, membership: r.membership || '', lat: r.lat, lng: r.lng, inviteToken: r.invite_token, archivedAt: r.archived_at || null, editedAt: r.edited_at || null, editedBy: r.edited_by || '', directoryListed: r.directory_listed !== false, directoryContact: r.directory_contact !== false,
    activation: r.activated_at ? { activatedAt: r.activated_at, changes: r.changes || {}, directory: { listed: r.directory_listed, contact: r.directory_contact }, statusAnswer: r.status_answer } : null,
  };
}
export const STATUSES = ['Active', 'Check status', 'Expired', 'Not on either list'];

// ---- Staff edits to a member record (Admin → Members → Edit member).
export const MEMBERSHIPS = ['Preferred', 'Preferred Plus', 'Associate', 'Lifetime', 'Industry Partner', 'Honorary'];
const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
export function cleanMemberEdit(b) {
  const v = {
    name: S(b.name, 160), company: S(b.company, 200), email: S(b.email, 200).toLowerCase(), phone: S(b.phone, 40),
    address1: S(b.address1, 200), address2: S(b.address2, 200), city: S(b.city, 100), state: S(b.state, 2).toUpperCase(), zip: S(b.zip, 10),
    membership: S(b.membership, 60), status: S(b.status, 40), directory_listed: b.directoryListed !== false, directory_contact: b.directoryContact !== false,
  };
  if (!v.name && !v.company) return { error: 'Enter a contact name or a ranch / organization.' };
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) return { error: 'That email address doesn\'t look right.' };
  if (v.state && !/^[A-Z]{2}$/.test(v.state)) return { error: 'Use the two-letter state code, like TX.' };
  if (v.zip) {
    const ca = v.zip.toUpperCase().replace(/\s+/g, '');
    if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(ca)) v.zip = ca.slice(0, 3) + ' ' + ca.slice(3); // Canadian, e.g. T2P 1J9
    else if (!/^\d{5}(-\d{4})?$/.test(v.zip) && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(v.zip)) return { error: 'Use a ZIP code like 78701 or a postal code like T2P 1J9.' };
  }
  if (!STATUSES.includes(v.status)) return { error: 'Choose a status.' };
  return { v };
}
// Map location for a ZIP: from another member with the same ZIP, else the same city and state. null = not found.
export async function locate(zip, city, state, exceptId) {
  const z5 = String(zip || '').slice(0, 5);
  if (z5) { const r = (await q(`SELECT lat, lng FROM members WHERE left(zip, 5) = $1 AND lat IS NOT NULL AND id <> $2 LIMIT 1`, [z5, exceptId || 0]))[0]; if (r) return r; }
  if (city && state) { const r = (await q(`SELECT avg(lat) AS lat, avg(lng) AS lng FROM members WHERE lower(city) = lower($1) AND upper(state) = $2 AND lat IS NOT NULL AND id <> $3`, [city, state, exceptId || 0]))[0]; if (r && r.lat != null) return { lat: Number(r.lat), lng: Number(r.lng) }; }
  return null;
}
