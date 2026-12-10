import { ensureDemo, DEMO_KEY } from '../../../../lib/reg-demo.js';
import { json, fail, currentAdmin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { publicView } from '../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Public: what the registration page needs for one event (tickets, prices today, places left, the form's fields).
export const GET = handler(async (req, { params }) => {
  const key = (await params).key;
  if (key === DEMO_KEY) await ensureDemo();
  const v = await publicView(key);
  if (!v) return fail('Event not found.', 404);
  v.staffPreview = !!(await currentAdmin()); // staff can test a draft event
  return json(v);
});
