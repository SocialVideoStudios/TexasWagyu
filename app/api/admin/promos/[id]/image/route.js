import { q } from '../../../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../../lib/auth.js';
import { handler } from '../../../../../../lib/handler.js';
import { saveImage } from '../../../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Staff: upload a banner or photo for one of TWA's own pop-up banners.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = String((await params).id);
  if (!(await q('SELECT 1 FROM partner_promos WHERE id = $1 AND partner_id IS NULL', [id])).length) return fail('Pop-up banner not found.', 404);
  const out = await saveImage(id, (await readJson(req)).dataUrl);
  if (out.error) return fail(out.error);
  return json(out);
});
