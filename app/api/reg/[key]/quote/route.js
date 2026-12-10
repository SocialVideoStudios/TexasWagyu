import { json, fail, readJson } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { q } from '../../../../../lib/db.js';
import { priceBasket, basketOut } from '../../../../../lib/registration.js';
export const dynamic = 'force-dynamic';
// Public: price a basket (and check a discount code) before booking. The booking itself prices it again.
export const POST = handler(async (req, { params }) => {
  const b = await readJson(req);
  const r = await priceBasket(q, (await params).key, b.items, b.currency, b.code);
  if (r.error) return json({ error: r.error, soldOut: !!r.soldOut }, 400);
  return json(basketOut(r));
});
