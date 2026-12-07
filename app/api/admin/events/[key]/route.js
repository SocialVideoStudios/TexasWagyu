import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { getEvent, eventOut, cleanOptions, clip, STATUSES } from '../../../../../lib/events.js';
import { payoutOptions } from '../../../../../lib/payouts.js';
const withPay = (ev) => Object.assign(eventOut(ev), { payee: ev.payee || '', feeType: ev.fee_type || 'percent', feeValue: Number(ev.fee_value) || 0 });
export const dynamic = 'force-dynamic';

export const GET = handler(async (req, { params }) => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { key } = await params;
  const ev = await getEvent(key);
  return ev ? json(withPay(ev)) : fail('Event not found', 404);
});

// Staff: edit an event's details, status and sign-up options.
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { key } = await params;
  const ev = await getEvent(key);
  if (!ev) return fail('Event not found', 404);
  const b = await readJson(req);
  const title = clip(b.title, 140);
  if (!title) return fail('The event needs a title.');
  const status = STATUSES.includes(b.status) ? b.status : ev.status;
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : null);
  const cap = Number.parseInt(b.capacity, 10);
  const link = clip(b.link, 300);
  // Where the money goes and TWA's share
  let payee = ev.payee || '', feeType = ev.fee_type || 'percent', feeValue = Number(ev.fee_value) || 0;
  if (b.payee !== undefined) {
    payee = String(b.payee || '');
    if (payee && !(await payoutOptions()).some((o) => o.value === payee)) return fail('Choose who this event\'s payments go to.');
    feeType = b.feeType === 'flat' ? 'flat' : 'percent';
    feeValue = Math.max(0, Number(String(b.feeValue == null ? 0 : b.feeValue).replace(/[$,%\s]/g, '')) || 0);
    if (feeType === 'percent' && feeValue > 100) return fail('TWA\'s share can\'t be more than 100%.');
    if (!payee) feeValue = 0;
  }
  // Photo: '' removes it; a data:image URL (resized in the browser) replaces it; anything else keeps the current one.
  let photo = ev.photo;
  if (b.photo === '') photo = '';
  else if (typeof b.photo === 'string' && b.photo.startsWith('data:')) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo) || b.photo.length > 2800000) return fail('That photo couldn\'t be saved. Try a JPG or PNG under 2 MB.');
    photo = b.photo;
  }
  const rows = await q(`UPDATE events SET title=$2, tagline=$3, when_text=$4, starts_on=$5, ends_on=$6, where_text=$7, description=$8,
      status=$9, capacity=$10, tba=$11, options=$12, link=$13, photo=$14, payee=$15, fee_type=$16, fee_value=$17, updated_at=now() WHERE key=$1 RETURNING *`,
    [ev.key, title, clip(b.tagline, 160), clip(b.when, 160), date(b.startsOn), date(b.endsOn), clip(b.where, 200),
     clip(b.description, 4000), status, Number.isFinite(cap) && cap > 0 ? cap : null, !!b.tba,
     JSON.stringify(cleanOptions(b.options)), /^https?:\/\//i.test(link) ? link : '', photo, payee, feeType, feeValue]);
  return json(withPay(rows[0]));
});

// Staff: delete an event that nobody has signed up for (WagyuConX can't be deleted).
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { key } = await params;
  const ev = await getEvent(key);
  if (!ev) return fail('Event not found', 404);
  if (ev.key === 'connection') return fail('WagyuConX can\'t be deleted.', 400);
  const n = (await q('SELECT count(*)::int AS n FROM event_registrations WHERE event_key = $1', [ev.key]))[0].n;
  if (n) return fail('People have signed up for this event, so it can\'t be deleted. Set its status to Closed instead.', 409);
  await q('DELETE FROM events WHERE key = $1', [ev.key]);
  return json({ ok: true });
});
