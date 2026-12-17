import { headers } from 'next/headers';
import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { priceItems } from '../../../../lib/conx.js';
export const dynamic = 'force-dynamic';
const hits = new Map();
// A WagyuConX 2027 partnership request from the pop-up's cart. No payment is taken here:
// staff confirm availability and invoice (Admin → TWA Events → ConX partnership requests).
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  if (b.website) return json({ ok: true }); // honeypot
  const ip = ((await headers()).get('x-forwarded-for') || '').split(',')[0].trim();
  const now = Date.now(), h = hits.get(ip);
  if (h && now - h.start < 3600e3) { if (++h.n > 6) return fail('Too many requests. Please email communications@wagyu.org.au.', 429); } else hits.set(ip, { start: now, n: 1 });
  const clip = (s, n) => String(s || '').trim().slice(0, n);
  const name = clip(b.name, 120), company = clip(b.company, 160), email = clip(b.email, 200).toLowerCase(), phone = clip(b.phone, 40), notes = clip(b.notes, 2000);
  if (!name || !company) return fail('Please add your name and company.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.');
  const { items, total } = priceItems(b.items);
  if (!items.length) return fail('Your cart is empty. Add at least one partnership.');
  const ref = 'CX27-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  await q(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())`, ['conxreq:' + now + '-' + ref,
    JSON.stringify({ ref, name, company, email, phone, notes, items: items.map((x) => ({ id: x.id, name: x.name, price: x.price })), total, status: 'new', at: new Date().toISOString() })]);
  return json({ ok: true, ref, total });
});
