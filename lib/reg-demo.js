// Practice event for trying the registration system without signing in (registration-portal.html).
// It's a draft event (never listed on the site), card payments are always off, and anyone with the portal link can
// reset it back to the sample data. Only this event is open without an admin sign-in; real events still need one.
import { q } from './db.js';
import { currentAdmin } from './auth.js';
import { DEMO_KEY, saveConfig, createBooking, tx, logChange } from './registration.js';
export { DEMO_KEY };

export async function staffFor(key) {
  const a = await currentAdmin();
  if (a) return a;
  return key === DEMO_KEY ? { id: 0, name: 'Demo staff', email: 'demo' } : null;
}
export async function ensureDemo() {
  await q(`INSERT INTO events (key, title, tagline, when_text, where_text, status, sort_order, photo)
           VALUES ($1, 'WagyuConX Demo', 'Practice event · nothing here is real', 'May 2027', 'Fort Worth, Texas', 'draft', 99999, 'assets/wagyuconx-2027.webp')
           ON CONFLICT (key) DO NOTHING`, [DEMO_KEY]);
  if (!(await q('SELECT 1 FROM reg_events WHERE event_key = $1', [DEMO_KEY])).length) await resetDemo();
}
const PEOPLE = [
  ['James', 'Whitfield', 'Whitfield Cattle Co.', 'United States', 'Speaker', 'comp', 'full', { title: 'Owner' }],
  ['Elena', 'Ruiz', 'Lone Star Genetics', 'United States', 'Sponsor', 'comp', 'full', { dietary: 'Vegetarian' }],
  ['Hiro', 'Tanaka', 'Kagoshima Wagyu', 'Japan', 'Delegate', 'offline', 'full', {}],
  ['Megan', "O'Brien", 'Ranch Radio', 'United States', 'Media', 'comp', 'gala', {}],
  ['Dale', 'Hargrove', 'Hargrove Ranch', 'United States', 'Exhibitor', 'offline', 'full', { accessibility: 'Wheelchair access' }],
  ['Priya', 'Shah', 'Texas Wagyu Association', 'United States', 'Staff', 'comp', 'full', { title: 'Events' }],
  ['Grace', 'Holloway', 'Holloway Farms', 'Australia', 'Delegate', 'comp', 'full', {}],
  ['Marcus', 'Bell', 'Bell & Sons Feedyard', 'United States', 'Delegate', 'offline', 'full', { dietary: 'No shellfish' }],
];
export async function resetDemo() {
  await q('DELETE FROM reg_bookings WHERE event_key = $1', [DEMO_KEY]);
  await q('DELETE FROM reg_waitlist WHERE event_key = $1', [DEMO_KEY]);
  await q('DELETE FROM reg_codes WHERE event_key = $1', [DEMO_KEY]);
  await q('DELETE FROM reg_tickets WHERE event_key = $1', [DEMO_KEY]);
  const early = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
  const r = await saveConfig(DEMO_KEY, {
    status: 'open', paymentsOn: false, currencies: ['usd', 'aud'], capacity: 250, maxPerBooking: 6,
    fields: { badgeName: 'optional', title: 'optional', company: 'required', country: 'required', phone: 'optional', dietary: 'optional', accessibility: 'optional' },
    questions: [{ label: 'Will you attend the gala dinner?', type: 'select', options: ['Yes', 'No'], required: true }, { label: 'Join the ranch tour on day 3', type: 'checkbox' }],
    types: null, badgeTitle: 'WagyuConX 2027',
    intro: 'This is a practice event. Book as many people as you like: payments are off, so nothing is charged. Try the discount codes SPEAKER (free) and EARLY10 (10% off).',
    confirmNote: 'Venue: Fort Worth Stockyards. Badges are collected at the registration desk from 7:30am.',
    tickets: [
      { id: 'demo_full', name: 'Full delegate', description: 'All sessions, lunches, the trade show and the gala dinner.', price: 650, priceAud: 990, early: 550, earlyAud: 840, earlyUntil: early, attendeeType: 'Delegate', maxQty: 6 },
      { id: 'demo_day', name: 'Day pass', description: 'One day of sessions and the trade show.', price: 295, priceAud: 450, attendeeType: 'Delegate', maxQty: 6 },
      { id: 'demo_gala', name: 'Gala dinner only', description: 'The WagyuConX gala dinner.', price: 150, priceAud: 230, capacity: 3, attendeeType: 'Delegate', maxQty: 2 },
    ],
    codes: [{ code: 'SPEAKER', kind: 'free', maxUses: 20, note: 'Speakers' }, { code: 'EARLY10', kind: 'percent', value: 10 }],
  });
  if (r.error) throw new Error('Demo setup: ' + r.error);
  const { saveCodes } = await import('./registration.js');
  await saveCodes(DEMO_KEY, [{ code: 'SPEAKER', kind: 'free', maxUses: 20, note: 'Speakers' }, { code: 'EARLY10', kind: 'percent', value: 10 }]);
  const qid = r.config.questions[0].id;
  for (const [first, last, company, country, type, pay, t, extra] of PEOPLE) {
    await createBooking(DEMO_KEY, { currency: 'usd', buyer: { name: first + ' ' + last, email: first.toLowerCase() + '@example.com' },
      attendees: [Object.assign({ ticketId: t === 'gala' ? 'demo_gala' : 'demo_full', first, last, email: first.toLowerCase() + '@example.com', company, country, type, answers: { [qid]: 'Yes' } }, extra)] },
      { source: 'staff', payment: pay, by: 'Demo data' });
  }
  // A two-person online booking, as a buyer would make it.
  await createBooking(DEMO_KEY, { currency: 'aud', code: 'EARLY10', buyer: { name: 'Sarah Mitchell', email: 'sarah@example.com', org: 'Mitchell Wagyu' },
    attendees: [{ ticketId: 'demo_full', first: 'Sarah', last: 'Mitchell', badgeName: 'Sarah M.', email: 'sarah@example.com', company: 'Mitchell Wagyu', country: 'Australia', answers: { [qid]: 'Yes' } },
                { ticketId: 'demo_gala', first: 'Tom', last: 'Mitchell', email: 'tom@example.com', company: 'Mitchell Wagyu', country: 'Australia', answers: { [qid]: 'Yes' } }] }, { by: 'Online booking' });
  // Two people already checked in, and two on the waitlist.
  const done = await q(`SELECT id FROM reg_attendees WHERE event_key = $1 AND first_name IN ('James', 'Hiro')`, [DEMO_KEY]);
  await tx(async (x) => { for (const a of done) { await x(`UPDATE reg_attendees SET checked_in_at = now() - interval '20 minutes', checked_in_by = 'Demo staff' WHERE id = $1`, [a.id]); await logChange(x, a.id, 'Demo staff', 'Checked in'); } });
  for (const [name, email] of [['Will Carter', 'will@example.com'], ['Lucy Grant', 'lucy@example.com']])
    await q(`INSERT INTO reg_waitlist (event_key, ticket_id, name, email, qty) VALUES ($1, 'demo_gala', $2, $3, 2)`, [DEMO_KEY, name, email]);
}
