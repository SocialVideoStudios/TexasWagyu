// Database access for the TWA site. Runs on the server only.
// The connection string comes from the DATABASE_URL environment variable
// (supplied by Champion). It must never appear in code or in the browser.
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import seedMembers from '../data/members-seed.json';

let pool = null;
let ready = null;

function connectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || '';
}

export function getPool() {
  if (!pool) {
    const url = connectionString();
    if (!url) throw new Error('Database is not configured');
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    // Time limits so a stuck connection shows an error instead of hanging every request.
    pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 20000, connectionTimeoutMillis: 10000, query_timeout: 25000, ssl: local ? false : { rejectUnauthorized: true } });
  }
  return pool;
}

export const token = (n = 24) => randomBytes(n).toString('base64url');

// ---------- Schema migrations (run automatically, once per server start) ----------
const MIGRATIONS = [
  // 1: core tables
  `CREATE TABLE IF NOT EXISTS members (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '',
     address1 TEXT NOT NULL DEFAULT '', address2 TEXT NOT NULL DEFAULT '',
     city TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT '', zip TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'Active', membership TEXT NOT NULL DEFAULT '',
     lat DOUBLE PRECISION, lng DOUBLE PRECISION,
     invite_token TEXT UNIQUE,
     activated_at TIMESTAMPTZ, directory_listed BOOLEAN NOT NULL DEFAULT TRUE, directory_contact BOOLEAN NOT NULL DEFAULT TRUE,
     status_answer TEXT NOT NULL DEFAULT '', changes JSONB NOT NULL DEFAULT '{}'::jsonb,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX IF NOT EXISTS members_email_idx ON members (lower(email));
   CREATE TABLE IF NOT EXISTS admins (
     id SERIAL PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '',
     password_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, subject_id INTEGER NOT NULL,
     expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS partners (
     id TEXT PRIMARY KEY, member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
     company TEXT NOT NULL DEFAULT '', ein TEXT NOT NULL DEFAULT '', logo TEXT NOT NULL DEFAULT '', logo_status TEXT NOT NULL DEFAULT '',
     website TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '', contact_name TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
     paid_at TIMESTAMPTZ, paid_until TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS offerings (
     id TEXT PRIMARY KEY, partner_id TEXT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
     title TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '',
     has_discount BOOLEAN NOT NULL DEFAULT TRUE, discount_type TEXT NOT NULL DEFAULT 'percent', discount_value TEXT NOT NULL DEFAULT '',
     code TEXT NOT NULL DEFAULT '', redeem TEXT NOT NULL DEFAULT '', est_savings TEXT NOT NULL DEFAULT '', expires TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'draft', in_checkout BOOLEAN NOT NULL DEFAULT FALSE, sort_order INTEGER NOT NULL DEFAULT 999,
     submitted_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());`,
  // 2: staff invitations
  `CREATE TABLE IF NOT EXISTS staff_invites (
     id SERIAL PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
     created_by INTEGER REFERENCES admins(id) ON DELETE SET NULL, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now());`,
  // 3: member email + password sign-in
  `ALTER TABLE members ADD COLUMN IF NOT EXISTS password_hash TEXT;
   ALTER TABLE members ADD COLUMN IF NOT EXISTS password_set_at TIMESTAMPTZ;`,
  // 4: email list (imported from Mailchimp)
  `CREATE TABLE IF NOT EXISTS email_subscribers (
     id SERIAL PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'subscribed', rating INTEGER, source TEXT NOT NULL DEFAULT '',
     country TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '',
     is_member BOOLEAN NOT NULL DEFAULT FALSE, opted_in_at TIMESTAMPTZ, status_changed_at TIMESTAMPTZ,
     reason TEXT NOT NULL DEFAULT '', campaign TEXT NOT NULL DEFAULT '',
     imported_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE UNIQUE INDEX IF NOT EXISTS email_subscribers_email_idx ON email_subscribers (lower(email));`,
  // 5: TWA events and their sign-ups
  `CREATE TABLE IF NOT EXISTS events (
     key TEXT PRIMARY KEY, title TEXT NOT NULL, tagline TEXT NOT NULL DEFAULT '', when_text TEXT NOT NULL DEFAULT '',
     starts_on DATE, ends_on DATE, where_text TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'interest', capacity INTEGER, tba BOOLEAN NOT NULL DEFAULT FALSE,
     options JSONB NOT NULL DEFAULT '{}', photo TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 999,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS event_registrations (
     id SERIAL PRIMARY KEY, ref TEXT NOT NULL, event_key TEXT NOT NULL REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE,
     name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', ranch TEXT NOT NULL DEFAULT '', items JSONB NOT NULL DEFAULT '[]',
     total_cents INTEGER NOT NULL DEFAULT 0, payment_status TEXT NOT NULL DEFAULT 'unpaid', paid_at TIMESTAMPTZ,
     notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX IF NOT EXISTS event_registrations_event_idx ON event_registrations (event_key, created_at DESC);
   INSERT INTO events (key, title, tagline, when_text, where_text, description, status, tba, options, photo, link, sort_order)
   VALUES ('connection', 'WagyuConX 2027', 'Global conference · AWA × TWA', '2027 · dates to be announced', 'Fort Worth, Texas',
     'The global meeting place for the world''s luxury beef industry. Breeders, producers, feedlots, brands, processors, chefs, researchers and international buyers come together to connect, exchange ideas, experience the best of Wagyu and shape what''s next.', 'interest', TRUE, '{"admissions": [{"name": "Delegate registration", "price": 0, "details": "Pricing and dates to be announced · Notify me when registration opens"}], "addons": [{"name": "Cattleman''s Dinner", "price": 0, "details": "Ticketing to be announced · notify me"}], "sponsors": [{"name": "Lanyard Partner", "price": 2000, "details": "Conference partnership · on every delegate"}, {"name": "Bronze annual partner", "price": 4000, "details": "2 registrations, 3-month banner, ¼-page ads"}, {"name": "Morning Tea Break Partner", "price": 5000, "details": "Conference partnership · 5-minute speaking opportunity"}, {"name": "Lunch Break Partner", "price": 5000, "details": "Conference partnership · 5-minute speaking opportunity"}, {"name": "Charging Station Partner", "price": 5000, "details": "Conference partnership · 2 registrations"}, {"name": "Lounge Partner", "price": 6000, "details": "Conference partnership · 2 registrations, 10×10 trade site"}, {"name": "Silver annual partner", "price": 7000, "details": "3 registrations, 10×10 trade site, 6-month banner"}, {"name": "Gold annual partner", "price": 10000, "details": "4 registrations, 10×20 trade site, 12-month banner on WagyuConX, AWA & TWA sites"}, {"name": "Welcome Function Partner", "price": 12000, "details": "Signature partnership · naming rights, welcome address, 4 registrations, Gold benefits"}, {"name": "Cattleman''s Dinner Partner", "price": 15000, "details": "Signature partnership · naming rights, VIP table for four, 4 registrations, Gold benefits"}]}'::jsonb, 'assets/wagyuconx-2027.webp', 'https://wagyuconx.com', 1)
   ON CONFLICT (key) DO NOTHING;`,
  // 6: site settings (Stripe connection) and payments taken through Stripe
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY, value JSONB NOT NULL DEFAULT '{}', updated_by INTEGER REFERENCES admins(id) ON DELETE SET NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS payments (
     id SERIAL PRIMARY KEY, kind TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
     name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', amount_cents INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'usd',
     status TEXT NOT NULL DEFAULT 'pending', mode TEXT NOT NULL DEFAULT 'test', stripe_session TEXT, stripe_payment_intent TEXT,
     meta JSONB NOT NULL DEFAULT '{}', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE UNIQUE INDEX IF NOT EXISTS payments_session_idx ON payments (stripe_session) WHERE stripe_session IS NOT NULL;
   CREATE INDEX IF NOT EXISTS payments_created_idx ON payments (created_at DESC);`,
  // 7: Industry Partners' own Stripe accounts (Stripe Connect). Only the account ID is stored, never their keys.
  `ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_account TEXT;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_mode TEXT;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_state JSONB NOT NULL DEFAULT '{}';
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_connected_at TIMESTAMPTZ;`,
  // 8: offering price (one-time, monthly or yearly) and an ongoing discount after a free period
  `ALTER TABLE offerings ADD COLUMN IF NOT EXISTS price TEXT NOT NULL DEFAULT '';
   ALTER TABLE offerings ADD COLUMN IF NOT EXISTS price_period TEXT NOT NULL DEFAULT 'once';
   ALTER TABLE offerings ADD COLUMN IF NOT EXISTS after_type TEXT NOT NULL DEFAULT '';
   ALTER TABLE offerings ADD COLUMN IF NOT EXISTS after_value TEXT NOT NULL DEFAULT '';`,
  // 9: how members redeem an offering (checkboxes) + office phone and a free-text note
  `ALTER TABLE offerings ADD COLUMN IF NOT EXISTS redeem_methods TEXT NOT NULL DEFAULT '';
   ALTER TABLE offerings ADD COLUMN IF NOT EXISTS call_phone TEXT NOT NULL DEFAULT '';
   ALTER TABLE offerings ADD COLUMN IF NOT EXISTS redeem_note TEXT;`,
  // 10: direct messages (staff <-> member, member <-> member) and what each staff member has already seen (sidebar badges)
  `CREATE TABLE IF NOT EXISTS dm_threads (
     id SERIAL PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('staff', 'member')),
     member_a INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
     member_b INTEGER REFERENCES members(id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     last_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     last_preview TEXT NOT NULL DEFAULT ''
   );
   CREATE UNIQUE INDEX IF NOT EXISTS dm_threads_staff_uq ON dm_threads (member_a) WHERE kind = 'staff';
   CREATE UNIQUE INDEX IF NOT EXISTS dm_threads_pair_uq ON dm_threads (member_a, member_b) WHERE kind = 'member';
   CREATE INDEX IF NOT EXISTS dm_threads_b_idx ON dm_threads (member_b);
   CREATE TABLE IF NOT EXISTS dm_messages (
     id SERIAL PRIMARY KEY,
     thread_id INTEGER NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
     sender_member INTEGER REFERENCES members(id) ON DELETE SET NULL,
     sender_admin INTEGER REFERENCES admins(id) ON DELETE SET NULL,
     body TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   CREATE INDEX IF NOT EXISTS dm_messages_thread_idx ON dm_messages (thread_id, created_at);
   CREATE TABLE IF NOT EXISTS dm_reads (
     thread_id INTEGER NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
     reader TEXT NOT NULL,
     last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (thread_id, reader)
   );
   ALTER TABLE admins ADD COLUMN IF NOT EXISTS seen JSONB NOT NULL DEFAULT '{}';`,
  // 11: payout accounts (e.g. AuWA) and splitting event payments: the money goes to the partner's own Stripe account
  //     (a direct charge) and TWA keeps its share as a Stripe application fee.
  `CREATE TABLE IF NOT EXISTS payees (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     email TEXT NOT NULL DEFAULT '',
     country TEXT NOT NULL DEFAULT 'US',
     stripe_account TEXT,
     stripe_mode TEXT,
     stripe_state JSONB NOT NULL DEFAULT '{}',
     connect_token TEXT NOT NULL UNIQUE,
     connected_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   ALTER TABLE events ADD COLUMN IF NOT EXISTS payee TEXT NOT NULL DEFAULT '';
   ALTER TABLE events ADD COLUMN IF NOT EXISTS fee_type TEXT NOT NULL DEFAULT 'percent';
   ALTER TABLE events ADD COLUMN IF NOT EXISTS fee_value NUMERIC NOT NULL DEFAULT 0;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS account TEXT;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS app_fee_cents INTEGER;`,
  // 12: membership splits (e.g. AuWA's share of Preferred Plus) sent from TWA's payment to the partner's Stripe
  `ALTER TABLE payments ADD COLUMN IF NOT EXISTS transfer_id TEXT;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS transfer_cents INTEGER;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS transfer_to TEXT;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS transfer_error TEXT;
   ALTER TABLE payments ADD COLUMN IF NOT EXISTS transfer_reversed BOOLEAN NOT NULL DEFAULT FALSE;`,
  // 13: archived members (kept, but left out of lists, maps, the public directory and message search)
  `ALTER TABLE members ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
   ALTER TABLE members ADD COLUMN IF NOT EXISTS archived_by INTEGER REFERENCES admins(id) ON DELETE SET NULL;`,
  // 14: who last edited a member record in admin, and when
  `ALTER TABLE members ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
   ALTER TABLE members ADD COLUMN IF NOT EXISTS edited_by TEXT;`,
  // 15: member profile (dashboard → Profile & ranch contacts): website, about, photo, extra contacts, directory choices
  `ALTER TABLE members ADD COLUMN IF NOT EXISTS website TEXT NOT NULL DEFAULT '';
   ALTER TABLE members ADD COLUMN IF NOT EXISTS about TEXT NOT NULL DEFAULT '';
   ALTER TABLE members ADD COLUMN IF NOT EXISTS photo TEXT;
   ALTER TABLE members ADD COLUMN IF NOT EXISTS photo_key TEXT UNIQUE;
   ALTER TABLE members ADD COLUMN IF NOT EXISTS contacts JSONB NOT NULL DEFAULT '[]';
   ALTER TABLE members ADD COLUMN IF NOT EXISTS directory_profile BOOLEAN NOT NULL DEFAULT FALSE;`,
  // 16: Industry Partner pricing set by staff (free or a discount), and how many offerings are paid for
  `ALTER TABLE partners ADD COLUMN IF NOT EXISTS fee_discount_type TEXT NOT NULL DEFAULT '';
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS fee_discount_value NUMERIC NOT NULL DEFAULT 0;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS fee_note TEXT NOT NULL DEFAULT '';
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS fee_set_by TEXT;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS offering_slots INT;
   UPDATE partners SET offering_slots = greatest(1, (SELECT count(*) FROM offerings o WHERE o.partner_id = partners.id)) WHERE offering_slots IS NULL;`,
  // 17: partner associations in joint membership packages (e.g. AuWA in Preferred Plus): flagged, and a link TWA
  // sends them so they can connect their own Stripe account without a member login
  `ALTER TABLE partners ADD COLUMN IF NOT EXISTS association BOOLEAN NOT NULL DEFAULT FALSE;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS connect_token TEXT;
   ALTER TABLE partners ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT 'US';`,
  // 18: Industry Partner offers bought or claimed in the same checkout as a membership (Member Benefits cart).
  // Each priced item's money is sent to that partner's Stripe account after payment (TWA keeps 0%).
  `CREATE TABLE IF NOT EXISTS payment_items (
     id SERIAL PRIMARY KEY, payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
     offering_id TEXT, partner_id TEXT, partner_name TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '',
     amount_cents INTEGER NOT NULL DEFAULT 0, fee_cents INTEGER NOT NULL DEFAULT 0,
     transfer_id TEXT, transfer_error TEXT, transfer_reversed BOOLEAN NOT NULL DEFAULT FALSE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX IF NOT EXISTS payment_items_payment ON payment_items(payment_id);
   CREATE INDEX IF NOT EXISTS payment_items_partner ON payment_items(partner_id);`,
  // 19: companies staff made free (complimentary) before that also activated them: activate them now
  `UPDATE partners SET paid_at = now(), paid_until = now() + interval '1 year', offering_slots = greatest(coalesce(offering_slots, 0), 1), updated_at = now()
   WHERE fee_discount_type = 'free' AND (paid_until IS NULL OR paid_until < now());`,
  // 20: event registration (preview, see lib/registration.js): per-event setup, ticket types, discount codes,
  // bookings, one row per attendee (for lanyards and check-in), and a waitlist
  `CREATE TABLE IF NOT EXISTS reg_events (
     event_key TEXT PRIMARY KEY REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE,
     status TEXT NOT NULL DEFAULT 'draft', payments_on BOOLEAN NOT NULL DEFAULT FALSE, currencies TEXT NOT NULL DEFAULT 'usd',
     capacity INTEGER, max_per_booking INTEGER NOT NULL DEFAULT 10, fields JSONB NOT NULL DEFAULT '{}', questions JSONB NOT NULL DEFAULT '[]',
     types JSONB NOT NULL DEFAULT '[]', intro TEXT NOT NULL DEFAULT '', confirm_note TEXT NOT NULL DEFAULT '', badge_title TEXT NOT NULL DEFAULT '',
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS reg_tickets (
     id TEXT PRIMARY KEY, event_key TEXT NOT NULL REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE,
     name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price_cents INTEGER NOT NULL DEFAULT 0, price_aud_cents INTEGER,
     early_cents INTEGER, early_aud_cents INTEGER, early_until DATE, capacity INTEGER, attendee_type TEXT NOT NULL DEFAULT 'Delegate',
     max_qty INTEGER NOT NULL DEFAULT 10, sales_start DATE, sales_end DATE, active BOOLEAN NOT NULL DEFAULT TRUE, sort_order INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE IF NOT EXISTS reg_codes (
     id SERIAL PRIMARY KEY, event_key TEXT NOT NULL REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE,
     code TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'percent', value NUMERIC NOT NULL DEFAULT 0, value_aud NUMERIC,
     ticket_ids JSONB NOT NULL DEFAULT '[]', max_uses INTEGER, expires DATE, note TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT TRUE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (event_key, code));
   CREATE TABLE IF NOT EXISTS reg_bookings (
     id SERIAL PRIMARY KEY, ref TEXT NOT NULL UNIQUE, token TEXT NOT NULL UNIQUE, event_key TEXT NOT NULL REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE,
     buyer_name TEXT NOT NULL DEFAULT '', buyer_email TEXT NOT NULL DEFAULT '', buyer_phone TEXT NOT NULL DEFAULT '', buyer_org TEXT NOT NULL DEFAULT '',
     currency TEXT NOT NULL DEFAULT 'usd', subtotal_cents INTEGER NOT NULL DEFAULT 0, discount_cents INTEGER NOT NULL DEFAULT 0, total_cents INTEGER NOT NULL DEFAULT 0,
     refunded_cents INTEGER NOT NULL DEFAULT 0, code TEXT, status TEXT NOT NULL DEFAULT 'pending', source TEXT NOT NULL DEFAULT 'online', payment_id INTEGER,
     notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ, cancelled_at TIMESTAMPTZ, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX IF NOT EXISTS reg_bookings_event ON reg_bookings(event_key, created_at DESC);
   CREATE TABLE IF NOT EXISTS reg_attendees (
     id SERIAL PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES reg_bookings(id) ON DELETE CASCADE, event_key TEXT NOT NULL,
     ticket_id TEXT, ticket_name TEXT NOT NULL DEFAULT '', price_cents INTEGER NOT NULL DEFAULT 0,
     first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '', badge_name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
     title TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', attendee_type TEXT NOT NULL DEFAULT '',
     dietary TEXT NOT NULL DEFAULT '', accessibility TEXT NOT NULL DEFAULT '', answers JSONB NOT NULL DEFAULT '{}',
     code TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'active', checked_in_at TIMESTAMPTZ, checked_in_by TEXT, history JSONB NOT NULL DEFAULT '[]',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX IF NOT EXISTS reg_attendees_event ON reg_attendees(event_key);
   CREATE INDEX IF NOT EXISTS reg_attendees_booking ON reg_attendees(booking_id);
   CREATE TABLE IF NOT EXISTS reg_waitlist (
     id SERIAL PRIMARY KEY, event_key TEXT NOT NULL REFERENCES events(key) ON UPDATE CASCADE ON DELETE CASCADE, ticket_id TEXT,
     name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', qty INTEGER NOT NULL DEFAULT 1, note TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'waiting', created_at TIMESTAMPTZ NOT NULL DEFAULT now());`,
  // 21: Industry Partner promotions (lib/promos.js): a sign-up pop-up a partner builds once and TWA approves. The
  // partner edits `draft`; approving copies it to `live`, so the approved version keeps running while edits wait.
  `CREATE TABLE IF NOT EXISTS partner_promos (
     id TEXT PRIMARY KEY, partner_id TEXT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
     draft JSONB NOT NULL DEFAULT '{}', live JSONB, status TEXT NOT NULL DEFAULT 'draft', review_note TEXT NOT NULL DEFAULT '',
     funnel BOOLEAN NOT NULL DEFAULT FALSE, sort_order INTEGER NOT NULL DEFAULT 999,
     submitted_at TIMESTAMPTZ, approved_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE TABLE IF NOT EXISTS promo_images (
     id TEXT PRIMARY KEY, promo_id TEXT NOT NULL REFERENCES partner_promos(id) ON DELETE CASCADE,
     mime TEXT NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());`,
  // 22: pop-up banners can also show as a visitor scrolls a page (TWA picks the pages and how far down)
  `ALTER TABLE partner_promos ADD COLUMN IF NOT EXISTS scroll BOOLEAN NOT NULL DEFAULT FALSE;
   ALTER TABLE partner_promos ADD COLUMN IF NOT EXISTS scroll_pages TEXT NOT NULL DEFAULT '';
   ALTER TABLE partner_promos ADD COLUMN IF NOT EXISTS scroll_pct INTEGER NOT NULL DEFAULT 50;`,
  // 23: TWA's own pop-up banners (built by staff) have no partner
  `ALTER TABLE partner_promos ALTER COLUMN partner_id DROP NOT NULL;`,
  // 24: directory choices on by default (2026-12-14, TWA's request): photo & description shown unless the member unticks
  // it; members who joined online (the join step had switched listing and contact off for them) are listed.
  `UPDATE members SET directory_profile = TRUE WHERE NOT directory_profile;
   UPDATE members SET directory_listed = TRUE, directory_contact = TRUE
     WHERE NOT directory_listed AND NOT directory_contact AND activated_at IS NOT NULL AND abs(extract(epoch FROM activated_at - created_at)) < 120;`,
];

async function seed(client) {
  const { rows } = await client.query('SELECT count(*)::int AS n FROM members');
  if (rows[0].n > 0) return;
  for (const m of seedMembers) {
    await client.query(
      `INSERT INTO members (name, company, address1, address2, city, state, zip, email, phone, status, lat, lng, invite_token)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [m.name || '', m.company || '', m.address1 || '', m.address2 || '', m.city || '', m.state || '', m.zip || '',
       m.email || '', m.phone || '', m.status || 'Active', m.lat ?? null, m.lng ?? null, token()]);
  }
}

async function migrate() {
  const client = await getPool().connect();
  try {
    // Fast path: when every setup step is already recorded, there's nothing to do (and no lock is taken).
    try {
      const r = (await client.query('SELECT count(*)::int AS n, coalesce(max(version), 0)::int AS v FROM schema_migrations')).rows[0];
      if (r.v >= MIGRATIONS.length && r.n >= MIGRATIONS.length) return;
    } catch (e) { /* first run: the table doesn't exist yet */ }
    // Clear a setup lock stranded by an older version of this code (a session-level lock taken through a connection
    // pooler can stay held on a pooled connection after "unlock" went to another one). Best effort.
    try {
      await client.query(`SELECT pg_terminate_backend(l.pid) FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
        WHERE l.locktype = 'advisory' AND l.objid = 7413 AND l.granted AND a.pid <> pg_backend_pid()
          AND (a.state IS DISTINCT FROM 'active' OR a.query_start < now() - interval '2 minutes')`);
    } catch (e) { /* no permission or not supported: carry on */ }
    // All missing steps run in ONE transaction under a transaction-scoped lock (released by COMMIT/ROLLBACK on the
    // same connection, so it can't be left behind), with server-side time limits so nothing waits forever.
    await client.query('BEGIN');
    try {
      await client.query("SET LOCAL lock_timeout = '8s'");
      await client.query("SET LOCAL statement_timeout = '20s'");
      let locked = false;
      for (let i = 0; i < 30 && !locked; i++) {
        locked = (await client.query('SELECT pg_try_advisory_xact_lock(7414) AS ok')).rows[0].ok;
        if (!locked) await new Promise((res) => setTimeout(res, 250));
      }
      if (!locked) throw new Error('Database setup lock timeout');
      await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
      const done = new Set((await client.query('SELECT version FROM schema_migrations')).rows.map((r) => r.version));
      for (let i = 0; i < MIGRATIONS.length; i++) {
        const v = i + 1;
        if (done.has(v)) continue;
        await client.query(MIGRATIONS[i]);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING', [v]);
      }
      await seed(client);
      await client.query('COMMIT');
    } catch (e) { try { await client.query('ROLLBACK'); } catch (e2) {} throw e; }
  } finally {
    client.release();
  }
}

// A setup step that fails must not take the whole site down (2026-12-14: a step the live database user wasn't allowed
// to run blocked every request). Unless the database can't be reached at all, requests carry on and the step is
// retried a minute later; /api/health reports it as setupError.
export let setupError = null;
const unreachable = (e) => /connect|ECONNREFUSED|ENOTFOUND|timeout|not configured/i.test(String(e && e.message));
export function ensureReady() {
  if (!ready) ready = migrate().then(() => { setupError = null; }).catch((e) => {
    if (unreachable(e)) { ready = null; throw e; }
    setupError = (e && e.code ? e.code + ' ' : '') + String(e && e.message).slice(0, 160);
    console.error('[db] setup step failed; carrying on and retrying in 60s:', setupError);
    setTimeout(() => { ready = null; }, 60000);
  });
  return ready;
}

export async function q(text, params = []) {
  await ensureReady();
  return (await getPool().query(text, params)).rows;
}
