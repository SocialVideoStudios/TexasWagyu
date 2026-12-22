import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { stripeConfig, stripeApi } from '../../../../../lib/stripe.js';
export const dynamic = 'force-dynamic';

// Staff: delete an entry from Membership & billing. This removes TWA's record only: it never refunds,
// Stripe keeps its own record, and membership / partner status is left as it is.
// An unfinished checkout is closed at Stripe first, so it can't be paid after its record is gone.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const admin = await currentAdmin();
  if (!admin) return fail('Not signed in', 401);
  const id = parseInt((await params).id, 10);
  const p = (await q('SELECT id, status, stripe_session, mode, ref, amount_cents FROM payments WHERE id = $1', [id]))[0];
  if (!p) return json({ ok: true }); // already gone
  if (p.status === 'pending' && p.stripe_session) {
    const cfg = await stripeConfig().catch(() => null);
    if (cfg && cfg.mode === p.mode) {
      try { await stripeApi(cfg.secret, 'POST', 'checkout/sessions/' + encodeURIComponent(p.stripe_session) + '/expire', {}); }
      catch (e) {
        // Couldn't close it: it may already be expired (fine) or paid (keep the record).
        let paid = false;
        try { const s = await stripeApi(cfg.secret, 'GET', 'checkout/sessions/' + encodeURIComponent(p.stripe_session)); paid = s.status === 'complete'; } catch (e2) {}
        if (paid) return fail('That checkout was paid at Stripe, so the entry was kept. Refresh to see it as paid.', 409);
      }
    }
  }
  await q('DELETE FROM payments WHERE id = $1', [id]); // payment_items go with it
  console.log('[payments] entry', id, p.ref, p.status, 'deleted by', admin.email);
  return json({ ok: true });
});
