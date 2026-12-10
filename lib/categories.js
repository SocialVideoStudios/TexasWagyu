// Industry Partner business categories (settings key 'partner_categories'). Staff can add, rename and delete them
// (Admin → Industry Partners → Business categories). When a partner picks "Other" and names their own, it's tidied,
// matched against the list to catch misspellings ("Insurence" → "Insurance"), and added for everyone.
import { q } from './db.js';
import { getSetting, putSetting } from './stripe.js';

export const OTHER = 'Other';
export const DEFAULT_CATEGORIES = [
  'Animal health & vet', 'Auctions & cattle marketing', 'Banking & lending', 'Breeding & reproduction', 'Consulting & management',
  'Construction & ranch buildings', 'Education & training', 'Equipment & handling', 'Farm & ranch supplies', 'Feed & nutrition',
  'Financial & insurance', 'Financial planning', 'Genetics & semen', 'Hauling & transportation', 'Hay, forage & seed', 'Insurance',
  'Land & real estate', 'Legal services', 'Marketing & media', 'Processing & butchery', 'Restaurants & beef retail', 'Software & services',
  'Taxes & accounting', 'Water & irrigation',
];

const sortList = (a) => [...new Set(a)].filter((c) => c && c !== OTHER).sort((x, y) => x.localeCompare(y, 'en', { sensitivity: 'base' }));
export async function getCategories() {
  const v = await getSetting('partner_categories');
  return Array.isArray(v) ? sortList(v) : sortList(DEFAULT_CATEGORIES);
}
export async function putCategories(list, adminId) { const l = sortList(list); await putSetting('partner_categories', l, adminId); return l; }

// Small typo distance, so near-misses map onto an existing category.
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const key = (s) => s.toLowerCase().replace(/\band\b/g, '&').replace(/[^a-z0-9&]+/g, '');
// Tidy a typed category: spacing, "and" → "&", sentence case (short all-caps words like "AI" or "UTV" kept).
export function tidyCategory(raw) {
  let s = String(raw || '').replace(/[^\p{L}\p{N}&,'/\- ]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!s) return '';
  s = s.split(' ').map((w, i) => (/^and$/i.test(w) && i > 0 ? '&' : /^[A-Z0-9]{2,4}$/.test(w) ? w : i === 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join(' ');
  return s;
}
// The existing category this probably means (exact, or a likely misspelling), or null.
export function matchCategory(name, list) {
  const k = key(name); if (!k) return null;
  let best = null, bestD = 99;
  for (const c of list) {
    const ck = key(c);
    if (ck === k) return c;
    const d = lev(k, ck), allow = Math.max(1, Math.floor(Math.min(k.length, ck.length) / 6)); // ~1 typo per 6 letters
    if (d <= allow && d < bestD) { best = c; bestD = d; }
  }
  return best;
}
// A partner's chosen category: one from the list, or a new one they typed (added to the list).
export async function resolveCategory(chosen, typed) {
  const list = await getCategories();
  if (chosen && chosen !== OTHER && list.includes(chosen)) return { category: chosen };
  if (chosen && chosen !== OTHER) { const m = matchCategory(chosen, list); if (m) return { category: m }; }
  const t = tidyCategory(typed || (chosen !== OTHER ? chosen : ''));
  if (!t) return chosen === OTHER ? { category: OTHER } : { error: 'Choose a category.' };
  if (t.length < 3) return { error: 'Enter a category name of at least 3 letters.' };
  const m = matchCategory(t, list);
  if (m) return { category: m, corrected: m !== t ? t : null };
  await putCategories(list.concat(t));
  return { category: t, added: true };
}
// How many partner companies use each category (for the admin list).
export async function categoryCounts() {
  const rows = await q(`SELECT category, count(*)::int AS n FROM partners WHERE coalesce(category, '') <> '' GROUP BY category`);
  return Object.fromEntries(rows.map((r) => [r.category, r.n]));
}
