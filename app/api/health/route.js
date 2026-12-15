// Health check: confirms the server is running and can reach the database.
// Returns no configuration details.
import { ensureReady, getPool, setupError } from '../../../lib/db.js';
import { getSetting, unseal } from '../../../lib/stripe.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const out = { server: 'ok', time: new Date().toISOString(), database: 'not configured' };
  try {
    const t0 = Date.now();
    await ensureReady();
    await getPool().query('select 1');
    out.database = 'connected';
    out.latencyMs = Date.now() - t0;
    if (setupError) out.setupError = setupError; // a database setup step failed (the site still runs)
    // Card payments: 'on', 'off' (no keys saved) or 'keys-unreadable' (saved, but this server can't decrypt them, e.g.
    // after the database address changed; staff re-enter the keys). Never anything about the keys themselves.
    try { const v = await getSetting('stripe'); if (!v || !v.secret) out.stripe = 'off'; else { let ok = false; try { ok = !!unseal(v.secret); } catch (e) {} out.stripe = ok ? 'on' : 'keys-unreadable'; if (v.savedAt || v.connectedAt) out.stripeSaved = String(v.savedAt || v.connectedAt).slice(0, 10); } } catch (e) { out.stripe = 'unknown'; }
  } catch (e) {
    const m = String(e && e.message);
    out.database = /not configured/.test(m) ? 'not configured' : 'error';
    // What kind of problem (no configuration details): helps tell a setup step from an unreachable database.
    out.problem = /setup lock/i.test(m) ? 'setup-lock' : /connection timeout|timeout exceeded when trying to connect/i.test(m) ? 'connect-timeout' : /Query read timeout|statement timeout|canceling statement/i.test(m) ? 'query-timeout' : (e && e.code) ? 'pg-' + e.code : 'other';
  }
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
}
