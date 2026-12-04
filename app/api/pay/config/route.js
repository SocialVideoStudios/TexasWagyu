import { json } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { stripeConfig } from '../../../../lib/stripe.js';
export const dynamic = 'force-dynamic';

// Public: whether card payments are switched on (Stripe connected). Never returns secrets.
export const GET = handler(async () => {
  const cfg = await stripeConfig();
  return json({ enabled: !!cfg, mode: cfg ? cfg.mode : null });
});
