import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { token } from '../../../../lib/db.js';
import { handler } from '../../../../lib/handler.js';
import { adminMember, cleanMemberEdit, locate } from '../../../../lib/members.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const rows = await q('SELECT * FROM members ORDER BY id');
  return json(rows.map(adminMember));
});

// Staff: add a member to the roster by hand.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const { v, error } = cleanMemberEdit(await readJson(req));
  if (error) return fail(error);
  if (v.email) {
    const dup = (await q('SELECT name, company FROM members WHERE lower(email) = $1 AND archived_at IS NULL LIMIT 1', [v.email]))[0];
    if (dup) return fail('A member already uses that email (' + (dup.company || dup.name) + ').', 409);
  }
  const loc = await locate(v.zip, v.city, v.state, 0);
  const r = (await q(`INSERT INTO members (name, company, email, phone, address1, address2, city, state, zip, membership, status, directory_listed, directory_contact, lat, lng, invite_token, edited_at, edited_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, now(), $17) RETURNING *`,
    [v.name, v.company, v.email, v.phone, v.address1, v.address2, v.city, v.state, v.zip, v.membership, v.status, v.directory_listed, v.directory_contact, loc ? loc.lat : null, loc ? loc.lng : null, token(), a.name || a.email || 'Staff']))[0];
  return json(Object.assign(adminMember(r), { mapLocation: loc ? 'moved' : 'removed' }));
});
