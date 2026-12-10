import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { q } from '../../../../../../lib/db.js';
import { peopleFor, createBooking } from '../../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Staff: everyone registered, the waitlist and totals.
export const GET = handler(async (req, { params }) => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json(await peopleFor((await params).key));
});
// Staff: add a registration by hand (phone booking, speaker, sponsor guest): complimentary or paid offline.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const key = (await params).key, b = await readJson(req);
  if (b.waitlist) { // update a waitlist entry's status
    const st = ['waiting', 'contacted', 'booked', 'removed'].includes(b.status) ? b.status : 'waiting';
    await q('UPDATE reg_waitlist SET status = $3 WHERE id = $1 AND event_key = $2', [parseInt(b.waitlist, 10), key, st]);
    return json(await peopleFor(key));
  }
  const r = await createBooking(key, b, { source: 'staff', payment: b.payment === 'offline' ? 'offline' : 'comp', by: a.name || a.email, note: b.note });
  if (r.error) return fail(r.error);
  return json(Object.assign({ token: r.booking.token }, await peopleFor(key)));
});
