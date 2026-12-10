import { q } from '../../../../../lib/db.js';
import { json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Public: join the waitlist when an event or ticket is sold out.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const key = (await params).key, b = await readJson(req);
  const name = String(b.name || '').trim().slice(0, 120), email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  if (!name) return fail('Enter your name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email.');
  if (!(await q('SELECT 1 FROM events WHERE key = $1', [key])).length) return fail('Event not found.', 404);
  if ((await q(`SELECT 1 FROM reg_waitlist WHERE event_key = $1 AND lower(email) = $2 AND status = 'waiting'`, [key, email])).length) return json({ ok: true, already: true });
  await q(`INSERT INTO reg_waitlist (event_key, ticket_id, name, email, phone, qty, note) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [key, String(b.ticketId || '').slice(0, 60) || null, name, email, String(b.phone || '').slice(0, 40), Math.min(20, Math.max(1, parseInt(b.qty, 10) || 1)), String(b.note || '').slice(0, 500)]);
  return json({ ok: true });
});
