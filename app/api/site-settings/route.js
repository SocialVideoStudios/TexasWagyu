import { currentAdmin, json, fail, readJson, sameOrigin } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { getSetting, putSetting } from '../../../lib/stripe.js';
export const dynamic = 'force-dynamic';

// Site-wide switches staff set in Admin → Site settings. Public read (the homepage needs it).
const DEFAULTS = { snow: true, sleigh: true, cricket: false, soccer: false, fireworks: true };
async function effects() { return Object.assign({}, DEFAULTS, (await getSetting('site_effects')) || {}); }

export const GET = handler(async () => {
  const e = await effects();
  if (!(await currentAdmin())) { delete e.by; delete e.at; } // who changed it is for staff only
  return json({ effects: e });
});

export const PUT = handler(async (req) => {
  if (!(await sameOrigin())) return fail('Not allowed', 403);
  const a = await currentAdmin(); if (!a) return fail('Not signed in', 401);
  const b = await readJson(req), cur = await effects(), e = b.effects || {};
  const next = {};
  for (const k of Object.keys(DEFAULTS)) next[k] = typeof e[k] === 'boolean' ? e[k] : cur[k];
  await putSetting('site_effects', Object.assign(next, { by: a.name || a.email || 'Staff', at: new Date().toISOString() }), a.id);
  return json({ effects: await effects() });
});
