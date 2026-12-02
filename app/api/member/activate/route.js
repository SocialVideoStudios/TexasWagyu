import { q } from '../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, startSession, hashPassword } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { ownProfile, PROFILE_FIELDS } from '../../../../lib/member-profile.js';
export const dynamic = 'force-dynamic';
// A member confirms (and corrects) their details from their invite link, then is signed in.
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const b = await readJson(req);
  const r = (await q('SELECT * FROM members WHERE invite_token = $1', [String(b.t || '')]))[0];
  if (!r) return fail('This link is not valid.', 404);
  const v = {}; PROFILE_FIELDS.forEach((k) => { v[k] = String(b[k] ?? '').trim().slice(0, 200); });
  if (!v.name && !v.company) return fail('Add your name or ranch name.');
  if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail('Enter a valid email address.');
  const answer = ['yes', 'no', 'unsure'].includes(b.statusAnswer) ? b.statusAnswer : '';
  if (r.status === 'Check status' && !answer) return fail('Let us know whether your membership is current.');
  const pw = String(b.password || '');
  if (!r.password_hash && !pw) return fail('Create a password so you can sign in with your email.');
  if (pw && pw.length < 8) return fail('Use at least 8 characters for your password.');
  if (pw.length > 200) return fail('That password is too long.');
  const changes = Object.assign({}, r.changes || {});
  PROFILE_FIELDS.forEach((k) => { if ((r[k] || '') !== v[k]) changes[k] = { from: (changes[k] && changes[k].from !== undefined) ? changes[k].from : (r[k] || ''), to: v[k] }; });
  const listed = b.listed !== false, contact = listed && b.contact !== false;
  const row = (await q(`UPDATE members SET name=$1, company=$2, address1=$3, address2=$4, city=$5, state=$6, zip=$7, email=$8, phone=$9,
      changes=$10, directory_listed=$11, directory_contact=$12, status_answer=$13, activated_at=coalesce(activated_at, now()), updated_at=now()
      WHERE id=$14 RETURNING *`,
    [v.name, v.company, v.address1, v.address2, v.city, v.state, v.zip, v.email, v.phone, JSON.stringify(changes), listed, contact, answer, r.id]))[0];
  if (pw) await q('UPDATE members SET password_hash=$1, password_set_at=now() WHERE id=$2', [hashPassword(pw), r.id]);
  row.password_hash = pw ? 'set' : row.password_hash;
  await startSession('member', r.id);
  return json(ownProfile(row));
});
