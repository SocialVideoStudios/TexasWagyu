import { headers } from 'next/headers';
import { q } from '../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { blocked, failed } from '../../../lib/throttle.js';
export const dynamic = 'force-dynamic';

// Public newsletter signup. Adds the address to the staff Email list as "subscribed".
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const b = await readJson(req);
  if (b.website) return json({ ok: true }); // honeypot: bots fill hidden fields
  const email = String(b.email || '').trim().toLowerCase().slice(0, 254);
  const first = String(b.first_name || '').trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.');
  if (blocked('sub:' + email, 'sub:' + ip)) return fail('Too many tries. Please wait a few minutes and try again.', 429);
  failed('sub:' + email, 'sub:' + ip);
  await q(`INSERT INTO email_subscribers (email, first_name, status, source, opted_in_at)
           VALUES ($1, $2, 'subscribed', 'Website newsletter signup', now())
           ON CONFLICT (lower(email)) DO UPDATE SET status = 'subscribed',
             first_name = CASE WHEN email_subscribers.first_name = '' THEN EXCLUDED.first_name ELSE email_subscribers.first_name END,
             reason = '', status_changed_at = now(), updated_at = now()`, [email, first]);
  return json({ ok: true });
});
