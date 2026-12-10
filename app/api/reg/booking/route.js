import { json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { bookingByToken, getConfig } from '../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// A booking and its tickets, by the private link sent to the buyer (?t=token).
export const GET = handler(async (req) => {
  const b = await bookingByToken(new URL(req.url).searchParams.get('t'));
  if (!b) return fail('Booking not found.', 404);
  const cfg = await getConfig(b.eventKey);
  return json({ booking: b, event: cfg ? cfg.event : null, confirmNote: cfg ? cfg.confirmNote : '', badgeTitle: cfg ? cfg.badgeTitle : '' });
});
