// Health check: confirms the server is running and can reach the database.
// Returns no configuration details.
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CANDIDATES = ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL', 'NEON_DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'PGHOST'];

export async function GET() {
  const varName = CANDIDATES.find((k) => process.env[k] && /^postgres(ql)?:\/\//.test(process.env[k]));
  const out = { server: 'ok', time: new Date().toISOString(), database: 'not configured' };
  if (varName) {
    try {
      const sql = neon(process.env[varName]);
      const t0 = Date.now();
      const rows = await sql`select version() as v, now() as now`;
      out.database = 'connected';
      out.latencyMs = Date.now() - t0;
    } catch (e) {
      out.database = 'error';
      out.error = String(e.message || e).replace(/postgres(ql)?:\/\/[^\s]+/gi, '[hidden]').slice(0, 200);
    }
  }
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
}
