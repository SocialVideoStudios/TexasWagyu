// Event registration (PREVIEW: its pages aren't linked from the site yet).
// One booking can hold several attendees; each attendee gets their own row (badge/lanyard details, a ticket code
// for the QR, check-in). Ticket types have prices in USD (and optionally AUD), early-bird prices, capacity and sale
// dates. Discount codes take a % or amount off eligible tickets, or make them free. Payments only happen when staff
// turn them on for the event; until then bookings are saved as "preview" and nothing is charged.
import { q, token, getPool, ensureReady } from './db.js';

export const STATUSES = ['draft', 'open', 'closed'];
export const DEFAULT_TYPES = [
  { name: 'Delegate', color: '#102b60' }, { name: 'Speaker', color: '#af102c' }, { name: 'Exhibitor', color: '#1f7a47' },
  { name: 'Sponsor', color: '#b8860b' }, { name: 'Media', color: '#6a3d9a' }, { name: 'Staff', color: '#333333' },
];
// Standard attendee fields: 'required' | 'optional' | 'off'. First name, last name and email are always required.
export const DEFAULT_FIELDS = { badgeName: 'optional', title: 'optional', company: 'required', country: 'required', phone: 'optional', dietary: 'optional', accessibility: 'optional' };
export const FIELD_LABELS = { badgeName: 'Name on badge', title: 'Job title', company: 'Company / ranch', country: 'Country', phone: 'Mobile phone', dietary: 'Dietary requirements', accessibility: 'Accessibility needs' };
export const DEMO_KEY = 'reg-demo'; // practice event (lib/reg-demo.js)
const HOLD_MINUTES = 40; // an unpaid online booking holds its places this long while the buyer pays

const S = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);
const cents = (v) => { const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
const todayTX = () => new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10); // Texas date, near enough for sale windows
const ATT_CODE = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

export async function tx(fn) {
  await ensureReady();
  const c = await getPool().connect();
  try { await c.query('BEGIN'); const r = await fn((t, p) => c.query(t, p).then((x) => x.rows)); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; }
  finally { c.release(); }
}

// ---------- Setup ----------
export async function getConfig(key) {
  const ev = (await q('SELECT key, title, tagline, when_text, where_text, photo FROM events WHERE key = $1', [key]))[0];
  if (!ev) return null;
  const c = (await q('SELECT * FROM reg_events WHERE event_key = $1', [key]))[0] || {};
  const tickets = await q('SELECT * FROM reg_tickets WHERE event_key = $1 ORDER BY sort_order, name', [key]);
  return {
    event: { key: ev.key, title: ev.title, tagline: ev.tagline || '', when: ev.when_text || '', where: ev.where_text || '', photo: ev.photo || '' },
    status: c.status || 'draft', paymentsOn: !!c.payments_on, currencies: (c.currencies || 'usd').split(',').filter(Boolean),
    capacity: c.capacity == null ? null : c.capacity, maxPerBooking: c.max_per_booking || 10,
    fields: Object.assign({}, DEFAULT_FIELDS, c.fields || {}), questions: Array.isArray(c.questions) ? c.questions : [],
    types: Array.isArray(c.types) && c.types.length ? c.types : DEFAULT_TYPES,
    intro: c.intro || '', confirmNote: c.confirm_note || '', badgeTitle: c.badge_title || ev.title,
    tickets: tickets.map(ticketOut),
  };
}
function ticketOut(t) {
  return { id: t.id, name: t.name, description: t.description, price: t.price_cents / 100, priceAud: t.price_aud_cents == null ? null : t.price_aud_cents / 100,
    early: t.early_cents == null ? null : t.early_cents / 100, earlyAud: t.early_aud_cents == null ? null : t.early_aud_cents / 100,
    earlyUntil: t.early_until ? new Date(t.early_until).toISOString().slice(0, 10) : '', capacity: t.capacity, attendeeType: t.attendee_type, maxQty: t.max_qty,
    salesStart: t.sales_start ? new Date(t.sales_start).toISOString().slice(0, 10) : '', salesEnd: t.sales_end ? new Date(t.sales_end).toISOString().slice(0, 10) : '',
    active: t.active, sort: t.sort_order };
}

export async function saveConfig(key, b) {
  const ev = (await q('SELECT key FROM events WHERE key = $1', [key]))[0];
  if (!ev) return { error: 'Event not found.' };
  const status = STATUSES.includes(b.status) ? b.status : 'draft';
  if (key === DEMO_KEY) b.paymentsOn = false; // never take money on the practice event
  const currencies = Array.isArray(b.currencies) ? b.currencies.filter((c) => c === 'usd' || c === 'aud') : ['usd'];
  if (!currencies.length) currencies.push('usd');
  const cap = b.capacity === '' || b.capacity == null ? null : Math.max(0, parseInt(b.capacity, 10) || 0);
  const maxPer = Math.min(50, Math.max(1, parseInt(b.maxPerBooking, 10) || 10));
  const fields = {}; for (const k of Object.keys(DEFAULT_FIELDS)) fields[k] = ['required', 'optional', 'off'].includes((b.fields || {})[k]) ? b.fields[k] : DEFAULT_FIELDS[k];
  const questions = (Array.isArray(b.questions) ? b.questions : []).slice(0, 15).map((x, i) => ({
    id: S(x.id, 20) || 'q' + (i + 1) + '_' + token(3), label: S(x.label, 160), type: ['text', 'select', 'checkbox'].includes(x.type) ? x.type : 'text',
    options: (Array.isArray(x.options) ? x.options : String(x.options || '').split('\n')).map((o) => S(o, 80)).filter(Boolean).slice(0, 20), required: !!x.required,
  })).filter((x) => x.label && (x.type !== 'select' || x.options.length));
  const types = (Array.isArray(b.types) ? b.types : []).map((t) => ({ name: S(t.name, 30), color: /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '#102b60' })).filter((t) => t.name).slice(0, 12);
  // Tickets
  const tickets = Array.isArray(b.tickets) ? b.tickets : [];
  const errs = [];
  const clean = tickets.map((t, i) => {
    const name = S(t.name, 80); if (!name) { errs.push('Give each ticket type a name.'); return null; }
    const price = cents(t.price); if (price == null) errs.push('Enter a price for ' + name + ' (0 for free).');
    const aud = t.priceAud === '' || t.priceAud == null ? null : cents(t.priceAud);
    if (currencies.includes('aud') && aud == null) errs.push('Enter the AUD price for ' + name + ', or turn AUD off.');
    const early = t.early === '' || t.early == null ? null : cents(t.early), earlyAud = t.earlyAud === '' || t.earlyAud == null ? null : cents(t.earlyAud);
    const earlyUntil = /^\d{4}-\d{2}-\d{2}$/.test(t.earlyUntil || '') ? t.earlyUntil : null;
    if (early != null && !earlyUntil) errs.push('Set the date the early-bird price for ' + name + ' ends.');
    if (early != null && currencies.includes('aud') && earlyAud == null) errs.push('Enter the AUD early-bird price for ' + name + '.');
    return { id: /^[a-zA-Z0-9_-]{4,40}$/.test(t.id || '') ? t.id : 'tk_' + token(6), name, description: S(t.description, 400), price: price || 0, aud, early, earlyAud, earlyUntil,
      capacity: t.capacity === '' || t.capacity == null ? null : Math.max(0, parseInt(t.capacity, 10) || 0), attendeeType: S(t.attendeeType, 30) || 'Delegate',
      maxQty: Math.min(50, Math.max(1, parseInt(t.maxQty, 10) || 10)), salesStart: /^\d{4}-\d{2}-\d{2}$/.test(t.salesStart || '') ? t.salesStart : null,
      salesEnd: /^\d{4}-\d{2}-\d{2}$/.test(t.salesEnd || '') ? t.salesEnd : null, active: t.active !== false, sort: i };
  }).filter(Boolean);
  if (status === 'open' && !clean.some((t) => t.active)) errs.push('Add at least one ticket type before opening registration.');
  if (errs.length) return { error: errs[0] };
  await tx(async (x) => {
    await x(`INSERT INTO reg_events (event_key, status, payments_on, currencies, capacity, max_per_booking, fields, questions, types, intro, confirm_note, badge_title, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now())
             ON CONFLICT (event_key) DO UPDATE SET status=$2, payments_on=$3, currencies=$4, capacity=$5, max_per_booking=$6, fields=$7, questions=$8, types=$9, intro=$10, confirm_note=$11, badge_title=$12, updated_at=now()`,
      [key, status, !!b.paymentsOn, currencies.join(','), cap, maxPer, JSON.stringify(fields), JSON.stringify(questions), JSON.stringify(types.length ? types : DEFAULT_TYPES),
       S(b.intro, 2000), S(b.confirmNote, 2000), S(b.badgeTitle, 60)]);
    const keep = clean.map((t) => t.id);
    // Ticket types already booked aren't deleted, just switched off, so attendee records keep pointing at them.
    const used = (await x(`SELECT DISTINCT ticket_id FROM reg_attendees WHERE event_key = $1`, [key])).map((r) => r.ticket_id);
    await x(`DELETE FROM reg_tickets WHERE event_key = $1 AND NOT (id = ANY($2)) AND NOT (id = ANY($3))`, [key, keep, used]);
    await x(`UPDATE reg_tickets SET active = FALSE WHERE event_key = $1 AND NOT (id = ANY($2))`, [key, keep]);
    for (const t of clean) await x(`INSERT INTO reg_tickets (id, event_key, name, description, price_cents, price_aud_cents, early_cents, early_aud_cents, early_until, capacity, attendee_type, max_qty, sales_start, sales_end, active, sort_order)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (id) DO UPDATE SET name=$3, description=$4, price_cents=$5, price_aud_cents=$6, early_cents=$7, early_aud_cents=$8, early_until=$9, capacity=$10, attendee_type=$11, max_qty=$12, sales_start=$13, sales_end=$14, active=$15, sort_order=$16`,
      [t.id, key, t.name, t.description, t.price, t.aud, t.early, t.earlyAud, t.earlyUntil, t.capacity, t.attendeeType, t.maxQty, t.salesStart, t.salesEnd, t.active, t.sort]);
  });
  return { config: await getConfig(key) };
}

// ---------- Availability and prices ----------
// Places taken: attendees in bookings that are paid, free, preview, or unpaid but still inside the hold window.
async function taken(x, key) {
  const rows = await x(`SELECT a.ticket_id, count(*)::int AS n FROM reg_attendees a JOIN reg_bookings b ON b.id = a.booking_id
    WHERE a.event_key = $1 AND a.status = 'active' AND (b.status IN ('paid', 'free', 'preview', 'comp', 'offline') OR (b.status = 'pending' AND b.created_at > now() - interval '${HOLD_MINUTES} minutes'))
    GROUP BY a.ticket_id`, [key]);
  const by = Object.fromEntries(rows.map((r) => [r.ticket_id, r.n]));
  return { by, total: rows.reduce((t, r) => t + r.n, 0) };
}
export function unitPrice(t, currency, today = todayTX()) {
  const aud = currency === 'aud';
  const isEarly = t.early_until && new Date(t.early_until).toISOString().slice(0, 10) >= today && (aud ? t.early_aud_cents != null : t.early_cents != null);
  if (isEarly) return { cents: aud ? t.early_aud_cents : t.early_cents, early: true, full: aud ? t.price_aud_cents : t.price_cents };
  return { cents: aud ? t.price_aud_cents : t.price_cents, early: false, full: aud ? t.price_aud_cents : t.price_cents };
}
function onSale(t, today = todayTX()) {
  if (!t.active) return false;
  if (t.sales_start && new Date(t.sales_start).toISOString().slice(0, 10) > today) return false;
  if (t.sales_end && new Date(t.sales_end).toISOString().slice(0, 10) < today) return false;
  return true;
}
// Public view: open/closed, each ticket's price today, places left.
export async function publicView(key) {
  const cfg = await getConfig(key); if (!cfg) return null;
  const rows = await q('SELECT * FROM reg_tickets WHERE event_key = $1 AND active ORDER BY sort_order, name', [key]);
  const tk = await taken(q, key), today = todayTX();
  const eventLeft = cfg.capacity == null ? null : Math.max(0, cfg.capacity - tk.total);
  const tickets = rows.map((t) => {
    const left = t.capacity == null ? eventLeft : Math.max(0, Math.min(t.capacity - (tk.by[t.id] || 0), eventLeft == null ? Infinity : eventLeft));
    const prices = {}; for (const c of cfg.currencies) { const u = unitPrice(t, c, today); prices[c] = { price: u.cents == null ? null : u.cents / 100, full: u.full == null ? null : u.full / 100, early: u.early }; }
    return { id: t.id, name: t.name, description: t.description, prices, earlyUntil: t.early_until ? new Date(t.early_until).toISOString().slice(0, 10) : '',
      left: left === Infinity ? null : left, soldOut: left === 0, onSale: onSale(t, today), salesStart: t.sales_start ? new Date(t.sales_start).toISOString().slice(0, 10) : '', maxQty: t.max_qty, attendeeType: t.attendee_type };
  });
  return { event: cfg.event, status: cfg.status, paymentsOn: cfg.paymentsOn, currencies: cfg.currencies, maxPerBooking: cfg.maxPerBooking,
    fields: cfg.fields, fieldLabels: FIELD_LABELS, questions: cfg.questions, types: cfg.types.map((t) => t.name), intro: cfg.intro, soldOut: eventLeft === 0, left: eventLeft, tickets };
}

// Discount code for this event, or an error message.
async function findCode(x, key, code) {
  const c = S(code, 40).toUpperCase(); if (!c) return { code: null };
  const r = (await x(`SELECT * FROM reg_codes WHERE event_key = $1 AND upper(code) = $2`, [key, c]))[0];
  if (!r || !r.active) return { error: 'That discount code isn’t valid.' };
  if (r.expires && new Date(r.expires).toISOString().slice(0, 10) < todayTX()) return { error: 'That discount code has expired.' };
  if (r.max_uses != null) {
    const used = (await x(`SELECT count(*)::int AS n FROM reg_bookings WHERE event_key = $1 AND upper(code) = $2 AND status NOT IN ('cancelled', 'refunded') AND (status <> 'pending' OR created_at > now() - interval '${HOLD_MINUTES} minutes')`, [key, c]))[0].n;
    if (used >= r.max_uses) return { error: 'That discount code has been used up.' };
  }
  return { code: r };
}
function discountFor(code, ticketId, unit, currency) {
  if (!code) return 0;
  const ids = Array.isArray(code.ticket_ids) ? code.ticket_ids : [];
  if (ids.length && !ids.includes(ticketId)) return 0;
  if (code.kind === 'free') return unit;
  if (code.kind === 'percent') return Math.min(unit, Math.round(unit * Number(code.value) / 100));
  const amt = Math.round(Number(currency === 'aud' && code.value_aud != null ? code.value_aud : code.value) * 100);
  return Math.min(unit, Math.max(0, amt));
}

// Price a basket: items [{ ticketId, qty }]. Checks sale dates, places left, limits and the code.
export async function priceBasket(x, key, items, currency, code, staff = false) {
  const cfg = await getConfig(key);
  if (!cfg) return { error: 'Event not found.' };
  if (!cfg.currencies.includes(currency)) currency = cfg.currencies[0];
  const rows = await x('SELECT * FROM reg_tickets WHERE event_key = $1', [key]);
  const tk = await taken(x, key), today = todayTX();
  const want = {}; for (const it of items || []) { const n = Math.max(0, parseInt(it.qty, 10) || 0); if (n) want[it.ticketId] = (want[it.ticketId] || 0) + n; }
  const count = Object.values(want).reduce((a, b) => a + b, 0);
  if (!count) return { error: 'Choose at least one ticket.' };
  if (!staff && count > cfg.maxPerBooking) return { error: 'You can book up to ' + cfg.maxPerBooking + ' people at a time. For a larger group, please contact TWA.' };
  if (!staff && cfg.capacity != null && tk.total + count > cfg.capacity) return { error: cfg.capacity - tk.total > 0 ? 'Only ' + (cfg.capacity - tk.total) + ' places are left for this event.' : 'This event is sold out. You can join the waitlist.' , soldOut: cfg.capacity - tk.total <= 0 };
  const cd = await findCode(x, key, code); if (cd.error) return { error: cd.error };
  const lines = [];
  for (const [id, n] of Object.entries(want)) {
    const t = rows.find((r) => r.id === id);
    if (!t || (!staff && !onSale(t, today))) return { error: 'One of those tickets isn’t on sale.' };
    if (n > t.max_qty) return { error: 'You can book up to ' + t.max_qty + ' “' + t.name + '” tickets at a time.' };
    if (!staff && t.capacity != null && (tk.by[id] || 0) + n > t.capacity) { const l = t.capacity - (tk.by[id] || 0); return { error: l > 0 ? 'Only ' + l + ' “' + t.name + '” tickets are left.' : '“' + t.name + '” is sold out. You can join the waitlist.', soldOut: l <= 0 }; }
    const u = unitPrice(t, currency, today);
    if (u.cents == null) return { error: '“' + t.name + '” isn’t available in ' + currency.toUpperCase() + '.' };
    const off = discountFor(cd.code, id, u.cents, currency);
    lines.push({ ticketId: id, name: t.name, attendeeType: t.attendee_type, qty: n, unit: u.cents, early: u.early, full: u.full, off, each: u.cents - off });
  }
  const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0), discount = lines.reduce((a, l) => a + l.off * l.qty, 0);
  if (cd.code && !discount) return { error: 'That discount code doesn’t apply to these tickets.' };
  return { cfg, currency, lines, subtotal, discount, total: subtotal - discount, code: cd.code ? cd.code.code.toUpperCase() : null, count };
}
export function basketOut(b) {
  return { currency: b.currency, count: b.count, code: b.code, subtotal: b.subtotal / 100, discount: b.discount / 100, total: b.total / 100,
    lines: b.lines.map((l) => ({ ticketId: l.ticketId, name: l.name, qty: l.qty, unit: l.unit / 100, each: l.each / 100, early: l.early, full: l.full / 100, off: l.off / 100 })) };
}

// ---------- Attendee details ----------
export function cleanAttendee(a, cfg, i) {
  const who = 'attendee ' + (i + 1);
  const v = { first: S(a.first, 60), last: S(a.last, 60), email: S(a.email, 200).toLowerCase(), badgeName: S(a.badgeName, 40), title: S(a.title, 80), company: S(a.company, 100),
    country: S(a.country, 60), phone: S(a.phone, 40), dietary: S(a.dietary, 200), accessibility: S(a.accessibility, 200), type: S(a.type, 30), answers: {} };
  if (!v.first || !v.last) return { error: 'Enter the first and last name for ' + who + '.' };
  if (!/^\S+@\S+\.\S+$/.test(v.email)) return { error: 'Enter a valid email for ' + v.first + ' ' + v.last + '.' };
  for (const [k, mode] of Object.entries(cfg.fields)) {
    if (mode === 'off') v[k] = '';
    else if (mode === 'required' && !v[k]) return { error: 'Enter ' + FIELD_LABELS[k].toLowerCase() + ' for ' + v.first + ' ' + v.last + '.' };
  }
  for (const qn of cfg.questions) {
    let ans = a.answers ? a.answers[qn.id] : undefined;
    if (qn.type === 'checkbox') ans = !!ans;
    else { ans = S(ans, 300); if (qn.type === 'select' && ans && !qn.options.includes(ans)) ans = ''; }
    if (qn.required && !ans) return { error: 'Answer “' + qn.label + '” for ' + v.first + ' ' + v.last + '.' };
    v.answers[qn.id] = ans;
  }
  return { v };
}

// Staff forms: only name and email are required (the rest can be filled in later).
export function relaxed(cfg) {
  return Object.assign({}, cfg, { fields: Object.fromEntries(Object.keys(cfg.fields).map((k) => [k, cfg.fields[k] === 'off' ? 'off' : 'optional'])), questions: cfg.questions.map((x) => Object.assign({}, x, { required: false })) });
}

// ---------- Bookings ----------
// Create a booking with its attendees, holding the places. attendees[i].ticketId says which ticket each person has.
// opts.source 'staff' with opts.payment 'comp' | 'offline' records a staff booking (no card payment).
export async function createBooking(key, b, opts = {}) {
  const items = {}; for (const a of b.attendees || []) items[a.ticketId] = (items[a.ticketId] || 0) + 1;
  const cfgPre = await getConfig(key); if (!cfgPre) return { error: 'Event not found.' };
  if (key === DEMO_KEY && (await q(`SELECT count(*)::int AS n FROM reg_attendees WHERE event_key = $1`, [key]))[0].n > 400) return { error: 'The practice event is full. Use “Reset demo” on the portal to start again.' };
  if (opts.source !== 'staff' && !opts.allowDraft && cfgPre.status !== 'open') return { error: cfgPre.status === 'closed' ? 'Registration for this event is closed.' : 'Registration for this event isn’t open yet.' };
  const buyer = { name: S(b.buyer && b.buyer.name, 120), email: S(b.buyer && b.buyer.email, 200).toLowerCase(), phone: S(b.buyer && b.buyer.phone, 40), org: S(b.buyer && b.buyer.org, 120) };
  if (!buyer.name) return { error: 'Enter the name of the person booking.' };
  if (!/^\S+@\S+\.\S+$/.test(buyer.email)) return { error: 'Enter a valid email for the person booking.' };
  const att = [];
  const formCfg = opts.source === 'staff' ? relaxed(cfgPre) : cfgPre; // staff can leave optional details for later
  for (const [i, a] of (b.attendees || []).entries()) { const r = cleanAttendee(a, formCfg, i); if (r.error) return r; att.push(Object.assign(r.v, { ticketId: a.ticketId })); }
  try {
    return await tx(async (x) => {
      await x('SELECT pg_advisory_xact_lock(hashtext($1))', ['reg:' + key]); // one booking at a time per event, so places can't be oversold
      const bk = await priceBasket(x, key, Object.entries(items).map(([ticketId, qty]) => ({ ticketId, qty })), b.currency || 'usd', b.code, opts.source === 'staff');
      if (bk.error) return bk;
      let status;
      if (opts.source === 'staff') { status = opts.payment === 'offline' ? 'offline' : 'comp'; if (status === 'comp') { bk.discount = bk.subtotal; bk.total = 0; bk.lines.forEach((l) => { l.each = 0; }); } }
      else if (bk.total === 0) status = 'free';
      else status = bk.cfg.paymentsOn ? 'pending' : 'preview';
      const ref = 'REG-' + Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
      const booking = (await x(`INSERT INTO reg_bookings (ref, token, event_key, buyer_name, buyer_email, buyer_phone, buyer_org, currency, subtotal_cents, discount_cents, total_cents, code, status, source, notes, paid_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, CASE WHEN $13 IN ('free','comp','offline') THEN now() END) RETURNING *`,
        [ref, token(18), key, buyer.name, buyer.email, buyer.phone, buyer.org, bk.currency, bk.subtotal, bk.discount, bk.total, bk.code, status, opts.source || 'online', S(opts.note, 500)]))[0];
      const left = Object.fromEntries(bk.lines.map((l) => [l.ticketId, l]));
      for (const a of att) {
        const l = left[a.ticketId];
        let codeVal; for (;;) { codeVal = ATT_CODE(); if (!(await x('SELECT 1 FROM reg_attendees WHERE code = $1', [codeVal])).length) break; }
        await x(`INSERT INTO reg_attendees (booking_id, event_key, ticket_id, ticket_name, price_cents, first_name, last_name, badge_name, email, phone, title, company, country, attendee_type, dietary, accessibility, answers, code, history)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
          [booking.id, key, a.ticketId, l.name, l.each, a.first, a.last, a.badgeName || (a.first + ' ' + a.last), a.email, a.phone, a.title, a.company, a.country,
           (opts.source === 'staff' && a.type) || l.attendeeType, a.dietary, a.accessibility, JSON.stringify(a.answers), codeVal,
           JSON.stringify([{ at: new Date().toISOString(), by: opts.by || 'Online booking', change: 'Registered' }])]);
      }
      return { booking, basket: bk };
    });
  } catch (e) { console.error('[registration]', e); return { error: 'Couldn’t save the registration. Please try again.' }; }
}

export async function bookingByToken(t) {
  const b = (await q('SELECT * FROM reg_bookings WHERE token = $1', [S(t, 60)]))[0];
  if (!b) return null;
  return bookingOut(b, await q('SELECT * FROM reg_attendees WHERE booking_id = $1 ORDER BY id', [b.id]));
}
export function attendeeOut(a) {
  return { id: a.id, bookingId: a.booking_id, ticketId: a.ticket_id, ticket: a.ticket_name, price: a.price_cents / 100, first: a.first_name, last: a.last_name, badgeName: a.badge_name,
    email: a.email, phone: a.phone, title: a.title, company: a.company, country: a.country, type: a.attendee_type, dietary: a.dietary, accessibility: a.accessibility,
    answers: a.answers || {}, code: a.code, status: a.status, checkedInAt: a.checked_in_at, checkedInBy: a.checked_in_by, history: a.history || [], createdAt: a.created_at };
}
export function bookingOut(b, att) {
  return { id: b.id, ref: b.ref, token: b.token, eventKey: b.event_key, buyer: { name: b.buyer_name, email: b.buyer_email, phone: b.buyer_phone, org: b.buyer_org },
    currency: b.currency, subtotal: b.subtotal_cents / 100, discount: b.discount_cents / 100, total: b.total_cents / 100, refunded: b.refunded_cents / 100, code: b.code,
    status: b.status, source: b.source, notes: b.notes, createdAt: b.created_at, paidAt: b.paid_at, cancelledAt: b.cancelled_at, paymentId: b.payment_id,
    attendees: (att || []).map(attendeeOut) };
}
// Valid for entry: the booking is paid (or free, complimentary, paid offline, or a preview booking while testing).
export const ADMITS = ['paid', 'free', 'comp', 'offline', 'preview'];

// ---------- Staff ----------
export async function codesFor(key) {
  const rows = await q('SELECT * FROM reg_codes WHERE event_key = $1 ORDER BY created_at', [key]);
  const used = await q(`SELECT upper(code) AS code, count(*)::int AS n FROM reg_bookings WHERE event_key = $1 AND code IS NOT NULL AND status NOT IN ('cancelled','refunded','pending') GROUP BY upper(code)`, [key]);
  const u = Object.fromEntries(used.map((r) => [r.code, r.n]));
  return rows.map((r) => ({ id: r.id, code: r.code, kind: r.kind, value: Number(r.value), valueAud: r.value_aud == null ? null : Number(r.value_aud), ticketIds: r.ticket_ids || [],
    maxUses: r.max_uses, used: u[r.code.toUpperCase()] || 0, expires: r.expires ? new Date(r.expires).toISOString().slice(0, 10) : '', note: r.note, active: r.active }));
}
export async function saveCodes(key, list) {
  const seen = new Set(), clean = [];
  for (const c of Array.isArray(list) ? list : []) {
    const code = S(c.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!code) continue;
    if (seen.has(code)) return { error: 'The code ' + code + ' is listed twice.' };
    seen.add(code);
    const kind = ['percent', 'amount', 'free'].includes(c.kind) ? c.kind : 'percent';
    const value = kind === 'free' ? 0 : Number(c.value) || 0;
    if (kind === 'percent' && (value <= 0 || value > 100)) return { error: 'Enter a percentage between 1 and 100 for ' + code + '.' };
    if (kind === 'amount' && value <= 0) return { error: 'Enter the amount off for ' + code + '.' };
    clean.push({ code, kind, value, valueAud: c.valueAud === '' || c.valueAud == null ? null : Number(c.valueAud) || 0, ticketIds: Array.isArray(c.ticketIds) ? c.ticketIds.map((x) => S(x, 60)) : [],
      maxUses: c.maxUses === '' || c.maxUses == null ? null : Math.max(1, parseInt(c.maxUses, 10) || 1), expires: /^\d{4}-\d{2}-\d{2}$/.test(c.expires || '') ? c.expires : null, note: S(c.note, 200), active: c.active !== false });
  }
  await tx(async (x) => {
    await x('DELETE FROM reg_codes WHERE event_key = $1 AND NOT (code = ANY($2))', [key, clean.map((c) => c.code)]);
    for (const c of clean) await x(`INSERT INTO reg_codes (event_key, code, kind, value, value_aud, ticket_ids, max_uses, expires, note, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (event_key, code) DO UPDATE SET kind=$3, value=$4, value_aud=$5, ticket_ids=$6, max_uses=$7, expires=$8, note=$9, active=$10`,
      [key, c.code, c.kind, c.value, c.valueAud, JSON.stringify(c.ticketIds), c.maxUses, c.expires, c.note, c.active]);
  });
  return { codes: await codesFor(key) };
}
// Everyone registered for an event (with their bookings), the waitlist and totals.
export async function peopleFor(key) {
  const bookings = await q(`SELECT * FROM reg_bookings WHERE event_key = $1 AND NOT (status = 'pending' AND created_at < now() - interval '${HOLD_MINUTES} minutes') ORDER BY created_at DESC`, [key]);
  const att = bookings.length ? await q('SELECT * FROM reg_attendees WHERE booking_id = ANY($1) ORDER BY id', [bookings.map((b) => b.id)]) : [];
  const out = bookings.map((b) => bookingOut(b, att.filter((a) => a.booking_id === b.id)));
  const waitlist = (await q(`SELECT * FROM reg_waitlist WHERE event_key = $1 ORDER BY created_at`, [key])).map((w) => ({ id: w.id, ticketId: w.ticket_id, name: w.name, email: w.email, phone: w.phone, qty: w.qty, note: w.note, status: w.status, createdAt: w.created_at }));
  const valid = out.filter((b) => ADMITS.includes(b.status));
  const people = valid.flatMap((b) => b.attendees.filter((a) => a.status === 'active'));
  const money = {}; for (const b of out.filter((x) => x.status === 'paid')) money[b.currency] = (money[b.currency] || 0) + b.total - b.refunded;
  return { bookings: out, waitlist, stats: { bookings: valid.length, people: people.length, checkedIn: people.filter((a) => a.checkedInAt).length, collected: money,
    pending: out.filter((b) => b.status === 'pending').length, preview: out.filter((b) => b.status === 'preview').length } };
}
export async function logChange(x, id, by, change) {
  await x(`UPDATE reg_attendees SET history = history || $2::jsonb, updated_at = now() WHERE id = $1`, [id, JSON.stringify([{ at: new Date().toISOString(), by, change }])]);
}
