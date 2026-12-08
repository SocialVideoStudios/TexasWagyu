// Support, Privacy Policy and Terms of Service. These are the starting text; staff can edit
// them in the admin "Site privacy" tab (saved in settings as page_<slug>).
// Formatting: "## Heading", "### Subheading", "- list item", **bold**, [link text](url), blank line between paragraphs.
import { getSetting, putSetting, deleteSetting } from './stripe.js';

import { SITE_PAGES } from './site-pages-defaults.js';
export { SITE_PAGES };

const S = (v, n) => String(v == null ? '' : v).replace(/\r\n/g, '\n').slice(0, n);

export async function getSitePage(slug) {
  const d = SITE_PAGES[slug]; if (!d) return null;
  const saved = await getSetting('page_' + slug);
  return { slug, file: d.file, label: d.label, title: (saved && saved.title) || d.title, intro: saved ? saved.intro : d.intro, body: (saved && saved.body) || d.body, edited: !!saved, updatedAt: saved ? saved.at : null, updatedBy: saved ? saved.by : null };
}
export async function saveSitePage(slug, b, admin) {
  const d = SITE_PAGES[slug]; if (!d) return { error: 'Unknown page.' };
  const v = { title: S(b.title, 120).trim() || d.title, intro: S(b.intro, 400).trim(), body: S(b.body, 60000).trim(), at: new Date().toISOString(), by: admin.name || admin.email || 'Staff' };
  if (!v.body) return { error: 'The page can’t be empty.' };
  await putSetting('page_' + slug, v, admin.id);
  return { ok: true };
}
export async function resetSitePage(slug) { if (SITE_PAGES[slug]) await deleteSetting('page_' + slug); }
