import { json } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { publicPricing } from '../../../lib/pricing.js';
export const dynamic = 'force-dynamic';
// Public: the membership cards and Industry Partner fees the website shows (set in Admin → Pricing).
export const GET = handler(async () => json(await publicPricing()));
