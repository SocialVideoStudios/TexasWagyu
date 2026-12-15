import { headers } from 'next/headers';
import { q, token } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, startSession, hashPassword } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { blocked, failed } from '../../../../lib/throttle.js';
import { stripeConfig } from '../../../../lib/stripe.js';
import { membershipPlans } from '../../../../lib/pricing.js';
export const dynamic = 'force-dynamic';
// Someone joins from the website: create their member record with the password they chose and sign them in.
// While card payments aren't connected the membership is saved as "Check status" for staff to confirm;
// with Stripe connected it also starts as "Check status" and the paid checkout marks it Active.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const ip = ((await headers()).get('x-forwarded-for') || '').split(',')[0].trim();
  const name = String(b.name || '').trim().slice(0, 200);
  const email = String(b.email || '').trim().slice(0, 200);
  const pw = String(b.password || '');
  if (name.length < 2) return fail('Enter your full name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address.');
  if (pw && pw.length < 8) return fail('Use at least 8 characters for your password.');
  if (pw.length > 200) return fail('That password is too long.');
  if (blocked('join', ip)) return fail('Too many sign-ups from here. Please try again in 15 minutes.', 429);
  const plans = await membershipPlans(); const plan = plans[b.plan] && plans[b.plan].visible ? b.plan : '';
  const existing = await q('SELECT id, password_hash, status, archived_at FROM members WHERE lower(email) = lower($1)', [email]);
  if (b.mode !== 'renew' && existing.some((r) => r.status === 'Active' && !r.archived_at)) // already a paid-up member: log in, don't pay again
    return json({ error: "You're already an active TWA member with this email. Log in to your member account instead.", code: 'active_member', hasPassword: existing.some((r) => r.status === 'Active' && r.password_hash) }, 409);
  if (existing.some((r) => r.password_hash)) return fail('There\'s already a TWA account with this email. Please sign in instead.', 409);
  if (existing.length) return fail('We already have this email on file. Use the invitation link TWA emailed you to set your password, or contact us.', 409);
  failed('join', ip); // counts sign-ups from one address
  const label = plan ? (plans[plan].memberType || plans[plan].name || plan) : '';
  // No password yet: the member creates one right after checkout, using this one-time setup code.
  const setup = pw ? null : token(24);
  const row = (await q(`INSERT INTO members (name, email, status, membership, activated_at, directory_listed, directory_contact, directory_profile, password_hash, password_set_at, invite_token, changes)
      VALUES ($1, $2, 'Check status', $3, now(), TRUE, TRUE, TRUE, $4, $5, $6, $7) RETURNING id`,
    [name, email, label, pw ? hashPassword(pw) : null, pw ? new Date() : null, setup, JSON.stringify({ joined: { from: '', to: 'Joined online' + (b.herdyard ? ' + Herd Yard' : '') } })]))[0];
  await startSession('member', row.id);
  const cfg = await stripeConfig().catch(() => null);
  return json({ ok: true, setup, paymentsLive: !!(cfg && cfg.secret) });
});
