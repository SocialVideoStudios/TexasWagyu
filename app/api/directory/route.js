import { q } from '../../../lib/db.js';
import { json } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
export const dynamic = 'force-dynamic';
// Public member directory. Active members (and those being confirmed) are listed with the
// details they chose to show; expired members show only name and company.
export const GET = handler(async () => {
  const rows = await q(`SELECT name, company, membership, status, address1, address2, city, state, zip, email, phone, directory_contact, directory_profile, website, about, photo_key, lat, lng
                        FROM members WHERE directory_listed AND archived_at IS NULL ORDER BY (status IN ('Active','Check status')) DESC, lower(coalesce(nullif(company,''), name))`);
  const out = rows.map((r) => {
    const live = r.status === 'Active' || r.status === 'Check status';
    const e = { NAME: r.name, COMPANY: r.company, MEMBERSHIP: r.membership, ACTIVE: live };
    if (live) {
      const city = [r.city, r.state].filter(Boolean).join(', ');
      Object.assign(e, r.directory_contact
        ? { ADDRESS1: r.address1, ADDRESS2: r.address2, CITY: city, ZIP: r.zip, EMAIL: r.email, PHONE: r.phone }
        : { ADDRESS1: '', ADDRESS2: '', CITY: city, ZIP: '', EMAIL: '', PHONE: '' });
      // Photo, description and website only when the member chose to show them.
      if (r.directory_profile) Object.assign(e, { ABOUT: r.about || '', WEBSITE: r.website || '', PHOTO: r.photo_key ? '/api/member-photo/' + r.photo_key : '' });
    }
    // Public map: Active members only, ZIP-area location rounded to ~1 km (never the street address).
    if (r.status === 'Active' && r.lat != null && r.lng != null) { e.LAT = Math.round(r.lat * 100) / 100; e.LNG = Math.round(r.lng * 100) / 100; }
    return e;
  });
  return Response.json(out, { headers: { 'cache-control': 'public, max-age=60' } });
});
