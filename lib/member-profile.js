export const PROFILE_FIELDS = ['name', 'company', 'address1', 'address2', 'city', 'state', 'zip', 'email', 'phone'];
// What a signed-in (or invited) member may see about their own record.
export function ownProfile(r) {
  const o = { id: r.id, status: r.status };
  PROFILE_FIELDS.forEach((k) => { o[k] = r[k]; });
  o.activatedAt = r.activated_at; o.directory = { listed: r.directory_listed, contact: r.directory_contact }; o.statusAnswer = r.status_answer; o.hasPassword = !!r.password_hash;
  return o;
}
