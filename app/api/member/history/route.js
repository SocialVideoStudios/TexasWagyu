import { q } from '../../../../lib/db.js';
import { currentMember, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// The signed-in member's purchases (Stripe payments made with their email) and event sign-ups.
export const GET = handler(async () => {
  const m = await currentMember(); if (!m) return fail('Please sign in.', 401);
  const email = String(m.email || '').toLowerCase();
  if (!email) return json({ purchases: [], events: [] });
  const pays = await q(`SELECT id, kind, ref, description, amount_cents, status, mode, paid_at, created_at, stripe_payment_intent, meta FROM payments
      WHERE lower(email) = $1 AND status IN ('paid', 'refunded') ORDER BY coalesce(paid_at, created_at) DESC LIMIT 200`, [email]);
  const regs = await q(`SELECT r.ref, r.items, r.total_cents, r.payment_status, r.created_at, e.key, e.title, e.when_text, e.where_text, e.starts_on, e.tba
      FROM event_registrations r JOIN events e ON e.key = r.event_key WHERE lower(r.email) = $1 ORDER BY r.created_at DESC LIMIT 100`, [email]);
  return json({
    purchases: pays.map((p) => ({ date: p.paid_at || p.created_at, what: p.description, kind: p.kind, order: p.ref || ('TWA-' + p.id), amount: p.amount_cents / 100, status: p.status, test: p.mode === 'test', paidTo: p.meta && p.meta.payout || '' })),
    events: regs.map((r) => ({ ref: r.ref, title: r.title, key: r.key, when: r.when_text, where: r.where_text, startsOn: r.starts_on, tba: r.tba, items: r.items || [], total: r.total_cents / 100, payment: r.payment_status, at: r.created_at })),
  });
});
