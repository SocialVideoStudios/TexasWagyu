import { headers } from 'next/headers';
import { q, token } from '../../../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { blocked, failed } from '../../../../../lib/throttle.js';
import { getEvent, eventOut, priceItems, clip } from '../../../../../lib/events.js';
export const dynamic = 'force-dynamic';

// Public sign-up. Saves who signed up and what they chose; prices come from the event itself.
// Card payments aren't connected yet, so priced sign-ups are saved as "unpaid" until staff mark them paid.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const { key } = await params;
  const ev = await getEvent(key);
  if (!ev || ev.status === 'draft' || ev.status === 'closed') return fail('Sign-ups for this event are closed.', 404);
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const b = await readJson(req);
  if (b.website) return json({ ok: true, ref: 'TWA-OK' }); // honeypot
  const name = clip(b.name, 120), email = clip(b.email, 254).toLowerCase(), ranch = clip(b.ranch, 160);
  if (!name) return fail('Please enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.');
  if (blocked('reg:' + email, 'reg:' + ip)) return fail('Too many sign-ups. Please wait a few minutes and try again.', 429);
  failed('reg:' + email, 'reg:' + ip);
  const items = priceItems(eventOut(ev).options, b.items);
  if (!items.length) return fail('Please choose at least one option.');
  const total = items.reduce((t, x) => t + x.price, 0);
  const ref = 'TWA-' + token(4).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
  await q(`INSERT INTO event_registrations (ref, event_key, name, email, ranch, items, total_cents, payment_status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [ref, ev.key, name, email, ranch, JSON.stringify(items), total * 100, total > 0 ? 'unpaid' : 'no_charge']);
  return json({ ok: true, ref, total, items });
});
