import { q } from '../../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { adminMember, STATUSES, cleanMemberEdit, locate } from '../../../../../lib/members.js';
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

// Staff: edit a member's record. Body: { name, company, email, phone, address1, address2, city, state, zip, membership, status, directoryListed, directoryContact }.
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const id = parseInt((await params).id, 10);
  const cur = (await q('SELECT * FROM members WHERE id = $1', [id]))[0];
  if (!cur) return fail('Member not found', 404);
  const { v, error } = cleanMemberEdit(await readJson(req));
  if (error) return fail(error);
  if (v.email && v.email !== String(cur.email || '').toLowerCase()) {
    const dup = (await q('SELECT name, company FROM members WHERE lower(email) = $1 AND id <> $2 AND archived_at IS NULL LIMIT 1', [v.email, id]))[0];
    if (dup) return fail('Another member already uses that email (' + (dup.company || dup.name) + ').', 409);
  }
  // Map location follows the address: look it up again if the ZIP, city or state changed.
  let lat = cur.lat, lng = cur.lng, moved = null;
  if (v.zip !== (cur.zip || '') || v.city.toLowerCase() !== String(cur.city || '').toLowerCase() || v.state !== String(cur.state || '').toUpperCase()) {
    const loc = await locate(v.zip, v.city, v.state, id);
    lat = loc ? loc.lat : null; lng = loc ? loc.lng : null; moved = loc ? 'moved' : 'removed';
  }
  const who = a.name || a.email || 'Staff';
  const r = (await q(`UPDATE members SET name=$2, company=$3, email=$4, phone=$5, address1=$6, address2=$7, city=$8, state=$9, zip=$10, membership=$11, status=$12,
      directory_listed=$13, directory_contact=$14, lat=$15, lng=$16, edited_at=now(), edited_by=$17, updated_at=now() WHERE id=$1 RETURNING *`,
    [id, v.name, v.company, v.email, v.phone, v.address1, v.address2, v.city, v.state, v.zip, v.membership, v.status, v.directory_listed, v.directory_contact, lat, lng, who]))[0];
  return json(Object.assign(adminMember(r), { mapLocation: moved }));
});
