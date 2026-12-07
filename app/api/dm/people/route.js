import { q } from '../../../../lib/db.js';
import { json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { who } from '../../../../lib/dm.js';
export const dynamic = 'force-dynamic';
// Who can I start a conversation with? Staff: any member. Members: current, directory-listed members (plus the TWA office).
export const GET = handler(async (req) => {
  const u = await who(req); if (!u) return fail('Please sign in.', 401);
  const term = String(new URL(req.url).searchParams.get('q') || '').trim().slice(0, 80);
  if (term.length < 2) return json({ people: [] });
  const like = '%' + term.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
  const rows = u.as === 'admin'
    ? await q(`SELECT id, name, company, city, state, status FROM members WHERE archived_at IS NULL AND (name ILIKE $1 OR company ILIKE $1 OR email ILIKE $1 OR city ILIKE $1) ORDER BY (status = 'Active') DESC, lower(coalesce(nullif(name,''), company)) LIMIT 20`, [like])
    : await q(`SELECT id, name, company, city, state FROM members WHERE archived_at IS NULL AND id <> $2 AND status IN ('Active', 'Check status') AND directory_listed AND (name ILIKE $1 OR company ILIKE $1 OR city ILIKE $1) ORDER BY lower(coalesce(nullif(name,''), company)) LIMIT 20`, [like, u.member.id]);
  return json({ people: rows.map((r) => ({ id: r.id, name: r.name || r.company, company: r.name ? r.company : '', place: [r.city, r.state].filter(Boolean).join(', '), status: u.as === 'admin' ? r.status : undefined })) });
});
