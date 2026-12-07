// Shapes a members row for the admin page (same field names the page already uses).
export function adminMember(r) {
  return {
    id: r.id, name: r.name, company: r.company, address1: r.address1, address2: r.address2, city: r.city, state: r.state, zip: r.zip,
    email: r.email, phone: r.phone, status: r.status, lat: r.lat, lng: r.lng, inviteToken: r.invite_token, archivedAt: r.archived_at || null,
    activation: r.activated_at ? { activatedAt: r.activated_at, changes: r.changes || {}, directory: { listed: r.directory_listed, contact: r.directory_contact }, statusAnswer: r.status_answer } : null,
  };
}
export const STATUSES = ['Active', 'Check status', 'Expired', 'Not on either list'];
