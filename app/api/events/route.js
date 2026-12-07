import { q } from '../../../lib/db.js';
import { json } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { eventOut } from '../../../lib/events.js';
export const dynamic = 'force-dynamic';
// Public: every event that isn't a draft, for the events page.
export const GET = handler(async () => {
  const rows = await q(`SELECT * FROM events WHERE status <> 'draft' ORDER BY sort_order, starts_on NULLS LAST, created_at`);
  return json({ events: rows.map(eventOut) });
});
