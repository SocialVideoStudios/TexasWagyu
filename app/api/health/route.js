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
    out.database = /not configured/.test(String(e.message)) ? 'not configured' : 'error';
  }
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
}
