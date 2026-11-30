import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { loadPartners } from '../../../../../lib/partners.js';
export const dynamic = 'force-dynamic';
// Approve or hide a partner's homepage logo.
export const PATCH = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { id } = await params;
  const b = await readJson(req);
  if (!['approved', 'hidden', 'pending'].includes(b.logoStatus)) return fail('Unknown logo status');
  const r = await q('UPDATE partners SET logo_status = $1, updated_at = now() WHERE id = $2 RETURNING id', [b.logoStatus, id]);
  if (!r[0]) return fail('Partner not found', 404);
  return json({ partner: (await loadPartners('id = $1', [id]))[0] });
});
