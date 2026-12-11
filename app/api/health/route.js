// Health check: confirms the server is running and can reach the database.
// Returns no configuration details.
import { ensureReady, getPool } from '../../../lib/db.js';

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
  } catch (e) {
    const m = String(e && e.message);
    out.database = /not configured/.test(m) ? 'not configured' : 'error';
    // What kind of problem (no configuration details): helps tell a setup step from an unreachable database.
    out.problem = /setup lock/i.test(m) ? 'setup-lock' : /connection timeout|timeout exceeded when trying to connect/i.test(m) ? 'connect-timeout' : /Query read timeout|statement timeout|canceling statement/i.test(m) ? 'query-timeout' : (e && e.code) ? 'pg-' + e.code : 'other';
  }
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
}
