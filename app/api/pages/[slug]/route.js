import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { getSitePage, saveSitePage, resetSitePage } from '../../../../lib/site-pages.js';
export const dynamic = 'force-dynamic';

// Public: the current text of Support, Privacy Policy or Terms of Service.
export const GET = handler(async (req, { params }) => {
  const { slug } = await params;
  const p = await getSitePage(slug);
  if (!p) return fail('Not found', 404);
  return json(p);
});

// Staff: save edits.
export const PUT = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const { slug } = await params;
  const r = await saveSitePage(slug, await readJson(req), a);
  if (r.error) return fail(r.error);
  return json(await getSitePage(slug));
});

// Staff: go back to the original text.
export const DELETE = handler(async (req, { params }) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  if (!(await currentAdmin())) return fail('Not signed in', 401);
  const { slug } = await params;
  await resetSitePage(slug);
  return json(await getSitePage(slug));
});
