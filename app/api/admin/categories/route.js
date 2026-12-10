import { q } from '../../../../lib/db.js';
import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { getCategories, putCategories, tidyCategory, matchCategory, categoryCounts, OTHER } from '../../../../lib/categories.js';
export const dynamic = 'force-dynamic';

async function out() { return { categories: await getCategories(), counts: await categoryCounts(), other: OTHER }; }
export const GET = handler(async () => {
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  return json(await out());
});
// Staff: { action: 'add', name } | { action: 'rename', name, to } | { action: 'delete', name }.
// Renaming updates every company using it; deleting moves them to "Other".
export const POST = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req), list = await getCategories(), name = String(b.name || '');
  if (b.action === 'add') {
    const t = tidyCategory(b.name); if (t.length < 3) return fail('Enter a category name of at least 3 letters.');
    const m = matchCategory(t, list); if (m) return fail('“' + m + '” is already on the list.');
    await putCategories(list.concat(t), a.id);
  } else if (b.action === 'rename') {
    if (!list.includes(name)) return fail('That category wasn’t found.', 404);
    const t = tidyCategory(b.to); if (t.length < 3) return fail('Enter a category name of at least 3 letters.');
    const others = list.filter((c) => c !== name), m = others.find((c) => c.toLowerCase() === t.toLowerCase());
    if (m) return fail('“' + m + '” is already on the list. Delete this one instead, then move its companies.');
    await putCategories(others.concat(t), a.id);
    await q('UPDATE partners SET category = $2, updated_at = now() WHERE category = $1', [name, t]);
  } else if (b.action === 'delete') {
    if (!list.includes(name)) return fail('That category wasn’t found.', 404);
    await putCategories(list.filter((c) => c !== name), a.id);
    await q('UPDATE partners SET category = $2, updated_at = now() WHERE category = $1', [name, OTHER]);
  } else return fail('Unknown action.');
  return json(await out());
});
