import { json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { getEvent, eventOut } from '../../../../lib/events.js';
export const dynamic = 'force-dynamic';

// Public event details (what the events page and sign-up show). Drafts stay hidden.
export const GET = handler(async (req, { params }) => {
  const { key } = await params;
  const ev = await getEvent(key);
  if (!ev || ev.status === 'draft') return fail('Event not found', 404);
  return json(eventOut(ev));
});
