// Shared helpers for TWA events and their sign-ups.
import { q } from './db.js';

export const STATUSES = ['draft', 'interest', 'open', 'closed'];
export const PAY = ['no_charge', 'unpaid', 'paid', 'refunded', 'cancelled'];
const GROUPS = ['admissions', 'addons', 'sponsors'];

export const clip = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);

// Options look like { admissions: [{ name, price, details }], addons: [...], sponsors: [...] }. Prices are whole dollars.
export function cleanOptions(o) {
  const out = {};
  for (const g of GROUPS) {
    const list = Array.isArray(o && o[g]) ? o[g] : [];
    out[g] = list.slice(0, 40).map((x) => ({
      name: clip(x && x.name, 120),
      price: Math.max(0, Math.min(1000000, Math.round(Number(x && x.price) || 0))),
      details: clip(x && x.details, 300),
    })).filter((x) => x.name);
  }
  return out;
}

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

export function eventOut(r) {
  return {
    key: r.key, title: r.title, tagline: r.tagline, when: r.when_text, startsOn: day(r.starts_on), endsOn: day(r.ends_on),
    where: r.where_text, description: r.description, status: r.status, capacity: r.capacity, tba: r.tba,
    options: cleanOptions(r.options), photo: String(r.photo || '').startsWith('data:') ? '/api/events/' + encodeURIComponent(r.key) + '/photo?v=' + new Date(r.updated_at).getTime() : (r.photo || ''), link: r.link, updatedAt: r.updated_at,
  };
}

export async function getEvent(key) {
  const rows = await q('SELECT * FROM events WHERE key = $1', [clip(key, 60)]);
  return rows[0] || null;
}

// Prices the chosen items from the event's own option list, so the browser can't set its own prices.
export function priceItems(options, names) {
  const all = [];
  for (const g of GROUPS) for (const x of options[g] || []) all.push(Object.assign({ group: g }, x));
  const items = [];
  for (const n of (Array.isArray(names) ? names : []).slice(0, 40)) {
    const want = clip(n && typeof n === 'object' ? n.name : n, 120);
    const hit = all.find((x) => x.name === want);
    if (hit && !items.some((i) => i.name === hit.name)) items.push({ name: hit.name, group: hit.group, price: hit.price });
  }
  return items;
}

export function regOut(r) {
  return {
    id: r.id, ref: r.ref, event: r.event_key, name: r.name, email: r.email, ranch: r.ranch, items: r.items || [],
    total: (r.total_cents || 0) / 100, paymentStatus: r.payment_status, paidAt: r.paid_at, notes: r.notes,
    isMember: !!r.is_member, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}
