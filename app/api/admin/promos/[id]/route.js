import { q } from '../../../../../lib/db.js';
import { json, fail, readJson, sameOrigin, currentAdmin } from '../../../../../lib/auth.js';
import { handler } from '../../../../../lib/handler.js';
import { MAX_FUNNEL, MAX_SCROLL, cleanPages, cleanDraft, missing, twaOwn, pruneImages } from '../../../../../lib/promos.js';
export const dynamic = 'force-dynamic';
// Staff: approve (the draft goes live), reject (with a note; any live version keeps running), take down (stops
// showing anywhere), show or hide in the sign-up funnel, and set the funnel order.
export const POST = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = String((await params).id), b = await readJson(req);
  const r = (await q('SELECT * FROM partner_promos WHERE id = $1', [id]))[0]; if (!r) return fail('Pop-up banner not found.', 404);
  if (b.action === 'approve') await q(`UPDATE partner_promos SET live = draft, status = 'approved', review_note = '', approved_at = now(), updated_at = now() WHERE id = $1`, [id]);
  else if (b.action === 'reject') await q(`UPDATE partner_promos SET status = 'rejected', review_note = $2, updated_at = now() WHERE id = $1`, [id, String(b.note || '').slice(0, 500)]);
  else if (b.action === 'takedown') await q(`UPDATE partner_promos SET live = NULL, funnel = FALSE, scroll = FALSE, status = CASE WHEN status = 'approved' THEN 'draft' ELSE status END, updated_at = now() WHERE id = $1`, [id]);
  else if (b.action === 'funnel') {
    if (b.on) {
      if (!r.live) return fail('Approve it first.');
      const n = (await q('SELECT count(*)::int AS n FROM partner_promos WHERE funnel AND id <> $1', [id]))[0].n;
      if (n >= MAX_FUNNEL) return fail('Up to ' + MAX_FUNNEL + ' pop-up banners can be in the sign-up at once. Turn one off first.');
    }
    await q('UPDATE partner_promos SET funnel = $2 WHERE id = $1', [id, !!b.on]);
  } else if (b.action === 'scroll') { // show as a visitor scrolls: on/off, which pages (blank = all public pages), how far down
    if (b.on && !r.live) return fail('Approve it first.');
    if (b.on && !r.scroll) { const n = (await q('SELECT count(*)::int AS n FROM partner_promos WHERE scroll AND id <> $1', [id]))[0].n; if (n >= MAX_SCROLL) return fail('Up to ' + MAX_SCROLL + ' pop-up banners can show on scroll at once. Turn one off first.'); }
    const pct = [25, 50, 75].includes(Number(b.pct)) ? Number(b.pct) : (r.scroll_pct || 50);
    await q('UPDATE partner_promos SET scroll = $2, scroll_pages = $3, scroll_pct = $4 WHERE id = $1', [id, b.on == null ? r.scroll : !!b.on, b.pages == null ? r.scroll_pages : cleanPages(b.pages), pct]);
  } else if (b.action === 'sort') await q('UPDATE partner_promos SET sort_order = $2 WHERE id = $1', [id, Math.max(0, Math.min(999, parseInt(b.sort, 10) || 0))]);
  else return fail('Unknown action.');
  return json({ ok: true });
});

// Staff: edit TWA's own banner. publish: true puts it live straight away (no approval step for TWA's own).
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = String((await params).id), b = await readJson(req);
  const r = (await q('SELECT * FROM partner_promos WHERE id = $1 AND partner_id IS NULL', [id]))[0]; if (!r) return fail('Pop-up banner not found.', 404);
  const d = cleanDraft(b.draft);
  for (const k of ['banner', 'photo']) if (d[k] && !(await q('SELECT 1 FROM promo_images WHERE id = $1 AND promo_id = $2', [d[k], id])).length) d[k] = '';
  let offerOk = false;
  if (d.action === 'offer' && d.offerId) { const o = (await q(`SELECT o.status, o.expires FROM offerings o JOIN partners p ON p.id = o.partner_id WHERE o.id = $1 AND p.paid_until > now()`, [d.offerId]))[0]; offerOk = !!(o && o.status === 'approved' && !(o.expires && o.expires < new Date().toISOString().slice(0, 10))); if (!o) d.offerId = ''; }
  if (b.publish) {
    const need = missing(d, offerOk);
    if (need.length) return fail('Before publishing: ' + need.join('; ') + '.');
    await q(`UPDATE partner_promos SET draft = $2, live = $2, status = 'approved', approved_at = now(), review_note = '', updated_at = now() WHERE id = $1`, [id, JSON.stringify(d)]);
  } else {
    const same = r.live && JSON.stringify(cleanDraft(r.live)) === JSON.stringify(d);
    await q(`UPDATE partner_promos SET draft = $2, status = $3, updated_at = now() WHERE id = $1`, [id, JSON.stringify(d), same ? 'approved' : 'draft']);
  }
  await pruneImages(id);
  return json(await twaOwn());
});
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const id = String((await params).id);
  const r = (await q('SELECT id FROM partner_promos WHERE id = $1 AND partner_id IS NULL', [id]))[0];
  if (!r) return fail('Only TWA’s own pop-up banners can be deleted here. Use Take down for a partner’s.', 404);
  await q('DELETE FROM partner_promos WHERE id = $1', [id]);
  return json(await twaOwn());
});
