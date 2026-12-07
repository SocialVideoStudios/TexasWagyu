import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { adminMember, STATUSES } from '../../../../../lib/members.js';
export const dynamic = 'force-dynamic';
// Update a member's status, or archive / restore them ({ archived: true | false }).
export const PATCH = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const { id } = await params;
  const b = await readJson(req);
  if (typeof b.archived === 'boolean') {
    const r = await q('UPDATE members SET archived_at = CASE WHEN $1::boolean THEN coalesce(archived_at, now()) ELSE NULL END, archived_by = CASE WHEN $1 THEN $3::int ELSE NULL END, updated_at = now() WHERE id = $2 RETURNING *', [b.archived, Number(id), a ? a.id : null]);
    if (!r[0]) return fail('Member not found', 404);
    return json(adminMember(r[0]));
  }
  if (!STATUSES.includes(b.status)) return fail('Unknown status');
  const rows = await q('UPDATE members SET status = $1, updated_at = now() WHERE id = $2 RETURNING *', [b.status, Number(id)]);
  if (!rows[0]) return fail('Member not found', 404);
  return json(adminMember(rows[0]));
});
